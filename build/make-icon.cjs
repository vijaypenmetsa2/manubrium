// Renders the Manubrium icon to build/icon.png (1024px) using Electron's offscreen renderer.
// Run: node_modules/electron/dist/electron.exe build/make-icon.cjs
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const jelly = `
<svg viewBox="0 0 64 64" style="position:absolute;left:50%;top:51%;width:66%;height:66%;transform:translate(-50%,-50%);filter:drop-shadow(0 0 40px rgba(178,141,255,.75)) drop-shadow(0 0 90px rgba(255,143,199,.35))">
  <defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="8" y1="10" x2="56" y2="58">
    <stop offset="0" stop-color="#9fb0ff"/><stop offset=".55" stop-color="#bc97ff"/><stop offset="1" stop-color="#ff9bcd"/>
  </linearGradient></defs>
  <path d="M8 31 C8 9 56 9 56 31 C52 34 48 31 44 34 C40 31 36 31 32 34 C28 31 24 31 20 34 C16 31 12 34 8 31 Z" fill="url(#g)"/>
  <ellipse cx="24" cy="20" rx="7" ry="4" fill="#fff" opacity=".4" transform="rotate(-20 24 20)"/>
  <g fill="none" stroke="url(#g)" stroke-width="3.4" stroke-linecap="round">
    <path d="M16 35 c-2.5 6 3 10 0 17"/><path d="M26 36 c-2.5 7 3.5 11 0 21"/>
    <path d="M38 36 c2.5 7 -3.5 11 0 21"/><path d="M48 35 c2.5 6 -3 10 0 17"/>
  </g>
</svg>`;

const bubbles = [
  [180, 260, 14], [230, 330, 8], [790, 700, 12], [840, 640, 7], [760, 220, 9],
].map(([x, y, r]) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${r * 2}px;height:${r * 2}px;border-radius:50%;border:3px solid rgba(255,255,255,.22)"></div>`).join('');

const html = `<html><body style="margin:0;background:transparent">
<div style="width:1024px;height:1024px;display:grid;place-items:center">
  <div style="width:900px;height:900px;border-radius:220px;position:relative;overflow:hidden;
    background:radial-gradient(90% 80% at 50% 25%, #2a2160 0%, #120f2c 55%, #070815 100%);
    box-shadow:inset 0 0 0 8px rgba(178,141,255,.22)">
    <div style="position:absolute;inset:0;background:radial-gradient(45% 35% at 50% 40%, rgba(178,141,255,.35), transparent 70%)"></div>
    <div style="position:absolute;left:-60px;right:-60px;top:-40%;height:80%;background:repeating-linear-gradient(100deg, rgba(255,255,255,.035) 0 40px, transparent 40px 110px);transform:rotate(8deg)"></div>
    ${bubbles}
    ${jelly}
  </div>
</div></body></html>`;

app.whenReady().then(async () => {
  const w = new BrowserWindow({ width: 1024, height: 1024, show: false, transparent: true, frame: false, useContentSize: true, webPreferences: { offscreen: true } });
  await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  await new Promise((r) => setTimeout(r, 600));
  const img = await w.webContents.capturePage({ x: 0, y: 0, width: 1024, height: 1024 });
  fs.writeFileSync(path.join(__dirname, 'icon.png'), img.resize({ width: 1024, height: 1024 }).toPNG());
  app.quit();
});
