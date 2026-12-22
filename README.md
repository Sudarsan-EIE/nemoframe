# Our Frame: the NemoFrame website

This is the phone website for **NemoFrame** (v2.4), a handmade photo frame built on an ESP32-S3. It sends love notes, photos, heart bursts and small controls (sleep, wake, brightness, theme) to the frame from anywhere. The frame answers with ticks:

| Tick | Meaning |
|---|---|
| ✓ | sent |
| ✓✓ | on the frame |
| ❤️ | read |
| 💗 | she sent a heart back |

## How it works

```
phone (this website)  →  HiveMQ + EMQX relays (both at once)  →  frame on home Wi-Fi
phone (this website)  ←  HiveMQ + EMQX relays                  ←  frame (status, ticks)
```

- **The pairing key:**
  - The frame makes a random 16-byte key and shows it as a QR code: **Settings › Connect phone › Anywhere ›**.
  - The QR code opens this website with the key after `#`. That part of an address never leaves the phone.
  - The key is kept in the phone's browser storage.
- **Mailboxes:** both mailboxes (MQTT topics `nemoframe/nf...`) are named from the key (HMAC-SHA-256), so they cannot be guessed.
- **Locking:**
  - Every message and photo is locked with ChaCha20 plus an HMAC-SHA-256 tag (`nfcrypto.js`). The frame uses the same code in C (`nfcrypto.h`).
  - The relay only ever sees random letters. Anything changed or forged is thrown away by the frame.
- **The relays** are two free public MQTT brokers, used at the same time (v2.5):
  - HiveMQ (`wss://broker.hivemq.com:8884/mqtt` for the phone, port 1883 for the frame)
  - EMQX (`wss://broker.emqx.io:8084/mqtt` for the phone, port 1883 for the frame)
  - Everything is sent to both; the frame uses the first copy and ignores the second. If one relay is down
    or blocked on a network, the other carries everything.
  - The frame keeps a saved session, so a relay holds messages for it while it is briefly offline.
  - If the frame loses power, the relays themselves tell the website "offline" (last will).
  - Photos go in pieces of 6000 letters and are put together on the frame.
  - (v2.4 used ntfy.sh, which refuses messages sent from some mobile networks.)

## Put it on GitHub Pages

1. Create a **public** repository named `nemoframe`.
2. Upload every file in this folder, including the `fonts` folder and `.nojekyll`.
3. Go to **Settings › Pages › Build and deployment**:
   - Source: *Deploy from a branch*
   - Branch: `main`, folder `/ (root)`
   - Save
4. After a minute the site is at `https://YOUR-NAME.github.io/nemoframe/`.
5. Put that address in the frame's `config.h` as `INTERNET_PAGE`, then upload the sketch again.

Nothing secret is in this repository. Each phone gets its key from the frame.

## Files

| File | What it is |
|---|---|
| `index.html` | the whole app (pairing, notes, photos, controls, history) |
| `nfcrypto.js` | the message lock (same as the frame's `nfcrypto.h`) |
| `sw.js`, `manifest.webmanifest`, icons | "Add to Home Screen": opens like an app and loads without signal |
| `fonts/` | Poppins and Caveat (SIL Open Font License) |

For testing on a PC with stand-in relays, add `?relays=ws://127.0.0.1:18081,ws://127.0.0.1:18082` to the address (see `webtest/test25.py` in the project).
`test.html` is the small internet test page (v2.4 test 1).
