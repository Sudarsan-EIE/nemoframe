// NemoFrame v3.2 - photos made for the frame's screen, the same way on the website and the phone page:
//  1. a clean resize (halved step by step, then each screen pixel the exact average of the photo
//     pixels under it - no jaggies, no blur),
//  2. a light touch of sharpness so faces and edges stay crisp on the little screen,
//  3. saved as a JPEG with full colour detail (4:4:4) at quality 92 - our own encoder, so every
//     phone and browser gives the frame the same clean picture.
(function (root) {
  'use strict';
  const ZZ = [0, 1, 5, 6, 14, 15, 27, 28, 2, 4, 7, 13, 16, 26, 29, 42, 3, 8, 12, 17, 25, 30, 41, 43,
    9, 11, 18, 24, 31, 40, 44, 53, 10, 19, 23, 32, 39, 45, 52, 54, 20, 22, 33, 38, 46, 51, 55, 60,
    21, 34, 37, 47, 50, 56, 59, 61, 35, 36, 48, 49, 57, 58, 62, 63];
  const YQT = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56,
    14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92,
    49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
  const CQT = [17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99,
    47, 66, 99, 99, 99, 99, 99, 99].concat(new Array(32).fill(99));
  const DC_L_BITS = [0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0];
  const DC_C_BITS = [0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0];
  const DC_VALS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const AC_L_BITS = [0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 0x7d];
  const AC_L_VALS = [0x01, 0x02, 0x03, 0x00, 0x04, 0x11, 0x05, 0x12, 0x21, 0x31, 0x41, 0x06, 0x13, 0x51, 0x61, 0x07, 0x22, 0x71, 0x14, 0x32, 0x81,
    0x91, 0xa1, 0x08, 0x23, 0x42, 0xb1, 0xc1, 0x15, 0x52, 0xd1, 0xf0, 0x24, 0x33, 0x62, 0x72, 0x82, 0x09, 0x0a, 0x16, 0x17, 0x18,
    0x19, 0x1a, 0x25, 0x26, 0x27, 0x28, 0x29, 0x2a, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3a, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48,
    0x49, 0x4a, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5a, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69, 0x6a, 0x73, 0x74, 0x75,
    0x76, 0x77, 0x78, 0x79, 0x7a, 0x83, 0x84, 0x85, 0x86, 0x87, 0x88, 0x89, 0x8a, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99,
    0x9a, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7, 0xa8, 0xa9, 0xaa, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6, 0xb7, 0xb8, 0xb9, 0xba, 0xc2, 0xc3,
    0xc4, 0xc5, 0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda, 0xe1, 0xe2, 0xe3, 0xe4, 0xe5,
    0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xf1, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7, 0xf8, 0xf9, 0xfa];
  const AC_C_BITS = [0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 0x77];
  const AC_C_VALS = [0x00, 0x01, 0x02, 0x03, 0x11, 0x04, 0x05, 0x21, 0x31, 0x06, 0x12, 0x41, 0x51, 0x07, 0x61, 0x71, 0x13, 0x22, 0x32, 0x81, 0x08,
    0x14, 0x42, 0x91, 0xa1, 0xb1, 0xc1, 0x09, 0x23, 0x33, 0x52, 0xf0, 0x15, 0x62, 0x72, 0xd1, 0x0a, 0x16, 0x24, 0x34, 0xe1, 0x25,
    0xf1, 0x17, 0x18, 0x19, 0x1a, 0x26, 0x27, 0x28, 0x29, 0x2a, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3a, 0x43, 0x44, 0x45, 0x46, 0x47,
    0x48, 0x49, 0x4a, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59, 0x5a, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69, 0x6a, 0x73, 0x74,
    0x75, 0x76, 0x77, 0x78, 0x79, 0x7a, 0x82, 0x83, 0x84, 0x85, 0x86, 0x87, 0x88, 0x89, 0x8a, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97,
    0x98, 0x99, 0x9a, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7, 0xa8, 0xa9, 0xaa, 0xb2, 0xb3, 0xb4, 0xb5, 0xb6, 0xb7, 0xb8, 0xb9, 0xba,
    0xc2, 0xc3, 0xc4, 0xc5, 0xc6, 0xc7, 0xc8, 0xc9, 0xca, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7, 0xd8, 0xd9, 0xda, 0xe2, 0xe3, 0xe4,
    0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xf2, 0xf3, 0xf4, 0xf5, 0xf6, 0xf7, 0xf8, 0xf9, 0xfa];
  const AASF = [1.0, 1.387039845, 1.306562965, 1.175875602, 1.0, 0.785694958, 0.541196100, 0.275899379];

  function huff(nbits, vals) {                       // canonical Huffman codes
    const code = new Uint16Array(256), len = new Uint8Array(256);
    let c = 0, k = 0;
    for (let l = 1; l <= 16; l++) {
      for (let i = 0; i < nbits[l - 1]; i++, k++) { code[vals[k]] = c++; len[vals[k]] = l; }
      c <<= 1;
    }
    return { code, len };
  }
  const H = { dcY: huff(DC_L_BITS, DC_VALS), dcC: huff(DC_C_BITS, DC_VALS), acY: huff(AC_L_BITS, AC_L_VALS), acC: huff(AC_C_BITS, AC_C_VALS) };

  function dct8(d, o, s) {                           // AAN forward DCT on 8 values, stride s
    const t0 = d[o] + d[o + 7 * s], t7 = d[o] - d[o + 7 * s], t1 = d[o + s] + d[o + 6 * s], t6 = d[o + s] - d[o + 6 * s];
    const t2 = d[o + 2 * s] + d[o + 5 * s], t5 = d[o + 2 * s] - d[o + 5 * s], t3 = d[o + 3 * s] + d[o + 4 * s], t4 = d[o + 3 * s] - d[o + 4 * s];
    let t10 = t0 + t3, t13 = t0 - t3, t11 = t1 + t2, t12 = t1 - t2;
    d[o] = t10 + t11; d[o + 4 * s] = t10 - t11;
    const z1 = (t12 + t13) * 0.707106781;
    d[o + 2 * s] = t13 + z1; d[o + 6 * s] = t13 - z1;
    t10 = t4 + t5; t11 = t5 + t6; t12 = t6 + t7;
    const z5 = (t10 - t12) * 0.382683433, z2 = t10 * 0.541196100 + z5, z4 = t12 * 1.306562965 + z5, z3 = t11 * 0.707106781;
    const z11 = t7 + z3, z13 = t7 - z3;
    d[o + 5 * s] = z13 + z2; d[o + 3 * s] = z13 - z2; d[o + s] = z11 + z4; d[o + 7 * s] = z11 - z4;
  }

  // RGBA pixels (ImageData) -> baseline JPEG bytes, 4:4:4, the given quality (1..100)
  function encode(img, quality) {
    const W = img.width, Hh = img.height, px = img.data;
    quality = Math.max(1, Math.min(100, quality || 92));
    const q = quality < 50 ? 5000 / quality : 200 - quality * 2;
    const yt = new Uint8Array(64), ct = new Uint8Array(64), fy = new Float32Array(64), fc = new Float32Array(64);
    for (let i = 0; i < 64; i++) {
      yt[ZZ[i]] = Math.max(1, Math.min(255, Math.floor((YQT[i] * q + 50) / 100)));
      ct[ZZ[i]] = Math.max(1, Math.min(255, Math.floor((CQT[i] * q + 50) / 100)));
    }
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        const k = r * 8 + c;
        fy[k] = 1 / (yt[ZZ[k]] * AASF[r] * AASF[c] * 8);
        fc[k] = 1 / (ct[ZZ[k]] * AASF[r] * AASF[c] * 8);
      }
    let out = new Uint8Array(Math.max(65536, W * Hh)), n = 0;
    const byte = (b) => { if (n === out.length) { const o = new Uint8Array(out.length * 2); o.set(out); out = o; } out[n++] = b; };
    const put = (a) => { for (let i = 0; i < a.length; i++) byte(a[i]); };
    let buf = 0, cnt = 0;
    const bits = (v, len) => {
      buf = ((buf << len) | (v & ((1 << len) - 1))) >>> 0;
      cnt += len;
      while (cnt >= 8) {
        const b = (buf >>> (cnt - 8)) & 0xFF;
        byte(b);
        if (b === 0xFF) byte(0);                       // byte stuffing
        cnt -= 8;
      }
      buf &= (1 << cnt) - 1;
    };
    const code = (v, h, run, isDc) => {
      let a = v < 0 ? -v : v, len = 0;
      while (a) { len++; a >>= 1; }
      const sym = isDc ? len : (run << 4) | len;
      bits(h.code[sym], h.len[sym]);
      if (len) bits(v < 0 ? v - 1 : v, len);
    };
    const qv = new Int32Array(64);
    const block = (b, ft, dc, hdc, hac) => {
      for (let i = 0; i < 8; i++) dct8(b, i * 8, 1);
      for (let i = 0; i < 8; i++) dct8(b, i, 8);
      for (let i = 0; i < 64; i++) { const v = b[i] * ft[i]; qv[ZZ[i]] = Math.round(v); }
      const diff = qv[0] - dc;
      code(diff, hdc, 0, true);
      let last = 63;
      while (last > 0 && qv[last] === 0) last--;
      for (let i = 1; i <= last; i++) {
        let run = 0;
        while (qv[i] === 0) { run++; i++; }
        while (run >= 16) { bits(hac.code[0xF0], hac.len[0xF0]); run -= 16; }
        code(qv[i], hac, run, false);
      }
      if (last < 63) bits(hac.code[0], hac.len[0]);     // end of block
      return qv[0];
    };
    // headers
    put([0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 0x4A, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
    put([0xFF, 0xDB, 0, 132, 0]); put(yt); byte(1); put(ct);
    put([0xFF, 0xC0, 0, 17, 8, Hh >> 8, Hh & 255, W >> 8, W & 255, 3, 1, 0x11, 0, 2, 0x11, 1, 3, 0x11, 1]);
    put([0xFF, 0xC4, 0x01, 0xA2]);
    byte(0x00); put(DC_L_BITS); put(DC_VALS);
    byte(0x10); put(AC_L_BITS); put(AC_L_VALS);
    byte(0x01); put(DC_C_BITS); put(DC_VALS);
    byte(0x11); put(AC_C_BITS); put(AC_C_VALS);
    put([0xFF, 0xDA, 0, 12, 3, 1, 0x00, 2, 0x11, 3, 0x11, 0, 63, 0]);
    const Y = new Float32Array(64), Cb = new Float32Array(64), Cr = new Float32Array(64);
    let dcY = 0, dcCb = 0, dcCr = 0;
    for (let my = 0; my < Hh; my += 8)
      for (let mx = 0; mx < W; mx += 8) {
        for (let y = 0; y < 8; y++) {
          const sy = Math.min(Hh - 1, my + y);
          for (let x = 0; x < 8; x++) {
            const p = (sy * W + Math.min(W - 1, mx + x)) * 4, r = px[p], g = px[p + 1], b = px[p + 2], i = y * 8 + x;
            Y[i] = 0.299 * r + 0.587 * g + 0.114 * b - 128;
            Cb[i] = -0.168736 * r - 0.331264 * g + 0.5 * b;
            Cr[i] = 0.5 * r - 0.418688 * g - 0.081312 * b;
          }
        }
        dcY = block(Y, fy, dcY, H.dcY, H.acY);
        dcCb = block(Cb, fc, dcCb, H.dcC, H.acC);
        dcCr = block(Cr, fc, dcCr, H.dcC, H.acC);
      }
    if (cnt) bits((1 << (8 - cnt)) - 1, 8 - cnt);      // fill the last byte with ones
    byte(0xFF); byte(0xD9);
    return out.slice(0, n);
  }

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // one dimension of an area-average resize: for each result pixel, the source pixels and how much of each
  function spans(sn, dn) {
    const r = sn / dn, idx = [], wt = [], start = new Int32Array(dn + 1);
    for (let k = 0; k < dn; k++) {
      start[k] = idx.length;
      const a = k * r, b = (k + 1) * r;
      for (let i = Math.floor(a); i < Math.min(sn, Math.ceil(b)); i++) {
        const w = Math.min(b, i + 1) - Math.max(a, i);
        if (w > 1e-6) { idx.push(i); wt.push(w / r); }
      }
    }
    start[dn] = idx.length;
    return { idx: Int32Array.from(idx), wt: Float32Array.from(wt), start };
  }

  // the part (sx, sy, sw, sh) of an image, picture or canvas, made dw x dh: halved step by step while it is
  // much bigger (the browser does that cleanly), then every result pixel is the exact average of what is under it
  function resize(src, sx, sy, sw, sh, dw, dh) {
    dw = Math.max(1, Math.round(dw)); dh = Math.max(1, Math.round(dh));
    const out = canvas(dw, dh), og = out.getContext('2d');
    og.imageSmoothingEnabled = true; og.imageSmoothingQuality = 'high';
    if (sw <= dw || sh <= dh) { og.drawImage(src, sx, sy, sw, sh, 0, 0, dw, dh); return out; }   // (enlarging)
    while (sw >= dw * 4 && sh >= dh * 4) {
      const c = canvas(Math.round(sw / 2), Math.round(sh / 2)), g = c.getContext('2d');
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
      src = c; sx = 0; sy = 0; sw = c.width; sh = c.height;
    }
    const iw = Math.round(sw), ih = Math.round(sh);
    let base = src;
    if (!(src instanceof HTMLCanvasElement) || sx || sy || iw !== src.width || ih !== src.height) {
      base = canvas(iw, ih);
      base.getContext('2d').drawImage(src, sx, sy, sw, sh, 0, 0, iw, ih);
    }
    const s = base.getContext('2d').getImageData(0, 0, iw, ih).data;
    const hx = spans(iw, dw), hy = spans(ih, dh);
    const tmp = new Float32Array(ih * dw * 3);                  // rows made narrow first
    for (let y = 0; y < ih; y++)
      for (let x = 0; x < dw; x++) {
        let r = 0, g = 0, b = 0;
        for (let j = hx.start[x]; j < hx.start[x + 1]; j++) {
          const p = (y * iw + hx.idx[j]) * 4, w = hx.wt[j];
          r += s[p] * w; g += s[p + 1] * w; b += s[p + 2] * w;
        }
        const t = (y * dw + x) * 3;
        tmp[t] = r; tmp[t + 1] = g; tmp[t + 2] = b;
      }
    const id = og.createImageData(dw, dh), d = id.data;
    for (let y = 0; y < dh; y++)
      for (let x = 0; x < dw; x++) {
        let r = 0, g = 0, b = 0;
        for (let j = hy.start[y]; j < hy.start[y + 1]; j++) {
          const t = (hy.idx[j] * dw + x) * 3, w = hy.wt[j];
          r += tmp[t] * w; g += tmp[t + 1] * w; b += tmp[t + 2] * w;
        }
        const p = (y * dw + x) * 4;
        d[p] = r + 0.5; d[p + 1] = g + 0.5; d[p + 2] = b + 0.5; d[p + 3] = 255;
      }
    og.putImageData(id, 0, 0);
    return out;
  }

  // a light unsharp mask: brings back the crispness that shrinking takes away (small changes are left alone,
  // so skin and skies stay smooth)
  function sharpen(c, amount) {
    const w = c.width, h = c.height, g = c.getContext('2d');
    if (w < 3 || h < 3) return c;
    const id = g.getImageData(0, 0, w, h), s = id.data, o = new Uint8ClampedArray(s);
    amount = amount == null ? 0.5 : amount;
    for (let y = 0; y < h; y++) {
      const r0 = Math.max(0, y - 1) * w * 4, r1 = y * w * 4, r2 = Math.min(h - 1, y + 1) * w * 4;
      for (let x = 0; x < w; x++) {
        const c0 = Math.max(0, x - 1) * 4, c1 = x * 4, c2 = Math.min(w - 1, x + 1) * 4;
        for (let k = 0; k < 3; k++) {
          const blur = (s[r0 + c0 + k] + 2 * s[r0 + c1 + k] + s[r0 + c2 + k] + 2 * s[r1 + c0 + k] + 4 * s[r1 + c1 + k] +
            2 * s[r1 + c2 + k] + s[r2 + c0 + k] + 2 * s[r2 + c1 + k] + s[r2 + c2 + k]) / 16;
          const v = s[r1 + c1 + k], diff = v - blur;
          const core = diff > 2 ? diff - 2 : diff < -2 ? diff + 2 : 0;   // tiny ripples (grain) are left alone
          o[r1 + c1 + k] = v + core * amount;
        }
      }
    }
    id.data.set(o);
    g.putImageData(id, 0, 0);
    return c;
  }

  // the whole canvas as the frame's JPEG
  function jpeg(c, quality) {
    return encode(c.getContext('2d').getImageData(0, 0, c.width, c.height), quality || 92);
  }

  root.NFPhoto = { encode, resize, sharpen, jpeg, QUALITY: 92, SHARP: 0.5 };
})(typeof self !== 'undefined' ? self : this);
