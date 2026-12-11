# Manubrium — a Jellyfin desktop client

Electron + React + Vite. Needs Jellyfin server 10.9 or newer.

## Run / build

```
npm install
npm run dev        # Vite + Electron with hot reload
npm run web        # browser only, at http://localhost:5173
npm run dist       # Windows installer + portable .exe in release/
```

> If `npm run dist` fails with an NSIS "could not open file" error, the project path is too long.
> Build from a shorter path (or `subst X: <project dir>` and build from `X:\`).

## Playback order

1. **Direct Play**: the original file, untouched (`/Videos/{id}/stream?static=true`)
2. **Direct Stream**: same static stream when only the container differs
3. **Transcode**: HLS via hls.js, used only when the server says the device can't decode the file

The device profile (`src/api/deviceProfile.js`) is built from what this Chromium build can actually
decode: H.264, HEVC (hardware), VP9, AV1, AAC/MP3/Opus/FLAC, plus MKV. If direct play fails in the
decoder, the player switches to a transcode at the same position on its own.

- Audio track switching keeps direct play (Electron's `AudioVideoTracks` feature is turned on)
- Text subtitles (SRT/ASS/VTT, embedded or external) are delivered as VTT and keep direct play.
  Only image subtitles (PGS/VobSub) need burn-in.
- Trickplay thumbnails on the seek bar, Skip Intro (media segments), Up Next, playback stats (`i`)

## Player keys

`Space`/`K` play/pause · `←`/`→` ±10s (Shift ±30s) · `↑`/`↓` volume · `F` fullscreen · `M` mute ·
`N` next episode · `I` stats · `0–9` jump to that tenth of the video · `Esc` back

## License

[GPL-3.0](LICENSE)
