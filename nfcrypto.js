// NemoFrame message lock (same as nfcrypto.h on the frame).
// A sealed message: 1 byte version | 12 bytes nonce | ChaCha20 ciphertext | 16 bytes HMAC-SHA-256 tag.
(function (g) {
  'use strict';
  const te = new TextEncoder();
  const subtle = g.crypto.subtle;

  const keyCache = new Map();
  async function hmacKey(raw) {
    const id = b64(raw);
    if (!keyCache.has(id)) keyCache.set(id, await subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']));
    return keyCache.get(id);
  }
  async function hmac(raw, data) {
    if (typeof data === 'string') data = te.encode(data);
    return new Uint8Array(await subtle.sign('HMAC', await hmacKey(raw), data));
  }
  async function sha256(data) {
    if (typeof data === 'string') data = te.encode(data);
    return new Uint8Array(await subtle.digest('SHA-256', data));
  }

  // ChaCha20 (RFC 8439), XOR in place
  function chacha20(key, nonce, counter, data) {
    const rd = (b, o) => (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0;
    const st = new Uint32Array(16);
    st[0] = 0x61707865; st[1] = 0x3320646e; st[2] = 0x79622d32; st[3] = 0x6b206574;
    for (let i = 0; i < 8; i++) st[4 + i] = rd(key, 4 * i);
    st[12] = counter;
    for (let i = 0; i < 3; i++) st[13 + i] = rd(nonce, 4 * i);
    const x = new Uint32Array(16);
    const ks = new Uint8Array(64);
    const kv = new DataView(ks.buffer);
    const rot = (v, r) => (v << r) | (v >>> (32 - r));
    const q = (a, b, c, d) => {
      x[a] += x[b]; x[d] = rot(x[d] ^ x[a], 16);
      x[c] += x[d]; x[b] = rot(x[b] ^ x[c], 12);
      x[a] += x[b]; x[d] = rot(x[d] ^ x[a], 8);
      x[c] += x[d]; x[b] = rot(x[b] ^ x[c], 7);
    };
    for (let pos = 0; pos < data.length; pos += 64) {
      x.set(st);
      for (let r = 0; r < 10; r++) {
        q(0, 4, 8, 12); q(1, 5, 9, 13); q(2, 6, 10, 14); q(3, 7, 11, 15);
        q(0, 5, 10, 15); q(1, 6, 11, 12); q(2, 7, 8, 13); q(3, 4, 9, 14);
      }
      for (let i = 0; i < 16; i++) kv.setUint32(4 * i, (x[i] + st[i]) >>> 0, true);
      const n = Math.min(64, data.length - pos);
      for (let i = 0; i < n; i++) data[pos + i] ^= ks[i];
      st[12]++;
    }
    return data;
  }

  // ---- text forms
  function b64(bytes, url) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    s = btoa(s);
    return url ? s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : s;
  }
  function unb64(s) {
    s = s.trim().replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  function b32(bytes) {
    let v = 0, bits = 0, out = '';
    for (const b of bytes) {
      v = (v << 8 | b) & 0xffff; bits += 8;
      while (bits >= 5) { bits -= 5; out += B32[(v >> bits) & 31]; }
    }
    if (bits) out += B32[(v << (5 - bits)) & 31];
    return out;
  }
  function unb32(s) {
    s = s.toUpperCase().replace(/[\s-]/g, '').replace(/0/g, 'O').replace(/1/g, 'I').replace(/8/g, 'B');
    let v = 0, bits = 0;
    const out = [];
    for (const c of s) {
      const d = B32.indexOf(c);
      if (d < 0) return null;
      v = (v << 5 | d) & 0xffff; bits += 5;
      if (bits >= 8) { bits -= 8; out.push((v >> bits) & 255); }
    }
    return new Uint8Array(out);
  }
  const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

  // ---- keys and topics from the 16-byte pairing key
  async function derive(raw) {
    return {
      inEnc: await hmac(raw, 'nf in enc'), inMac: await hmac(raw, 'nf in mac'),
      outEnc: await hmac(raw, 'nf out enc'), outMac: await hmac(raw, 'nf out mac'),
      topicIn: 'nf' + hex(await hmac(raw, 'nf in topic')).slice(0, 24),
      topicOut: 'nf' + hex(await hmac(raw, 'nf out topic')).slice(0, 24),
    };
  }

  async function seal(enc, mac, plain) {
    if (typeof plain === 'string') plain = te.encode(plain);
    const out = new Uint8Array(plain.length + 29);
    out[0] = 1;
    const nonce = g.crypto.getRandomValues(new Uint8Array(12));
    out.set(nonce, 1);
    out.set(plain, 13);
    chacha20(enc, nonce, 1, out.subarray(13, 13 + plain.length));
    const tag = await hmac(mac, out.subarray(0, 13 + plain.length));
    out.set(tag.subarray(0, 16), 13 + plain.length);
    return out;
  }
  // returns the plaintext bytes, or null if the message was not sealed with these keys
  async function open(enc, mac, box) {
    if (box.length < 29 || box[0] !== 1) return null;
    const n = box.length - 29;
    const tag = await hmac(mac, box.subarray(0, 13 + n));
    let d = 0;
    for (let i = 0; i < 16; i++) d |= tag[i] ^ box[13 + n + i];
    if (d) return null;
    const out = box.slice(13, 13 + n);
    chacha20(enc, box.subarray(1, 13), 1, out);
    return out;
  }

  g.NF = { hmac, sha256, chacha20, b64, unb64, b32, unb32, hex, derive, seal, open };
})(typeof window !== 'undefined' ? window : globalThis);
