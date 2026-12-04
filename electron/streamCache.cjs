// Read-ahead stream cache for direct play.
//
// The renderer plays `manubrium-stream://cache/?u=<server url>&mb=<size>`. Chromium sends
// normal HTTP Range requests to this handler; we answer them from an in-memory
// window that keeps downloading ahead of the playhead until it holds `mb` megabytes.
// This works like mpv's --cache / --demuxer-max-bytes, but for the Chromium player.

const MB = 1024 * 1024;
const CHUNK = 512 * 1024;
const MAX_WINDOWS = 2; // main playback window + one for container probes (e.g. moov at end)
const IDLE_MS = 20_000;

class Window {
  constructor(url, startPos, maxBytes) {
    this.url = url;
    this.max = maxBytes;
    this.backMax = Math.min(64 * MB, Math.floor(maxBytes / 4));
    this.chunks = []; // [{ start, buf }]
    this.winStart = startPos;
    this.winEnd = startPos;
    this.readPos = startPos;
    this.total = null;
    this.type = 'application/octet-stream';
    this.done = false;
    this.error = null;
    this.waiters = [];
    this.resume = null;
    this.lastUsed = Date.now();
    this.ctrl = new AbortController();
    this.ready = this._run(startPos);
    this.ready.catch(() => {});
  }

  _notify() {
    const w = this.waiters;
    this.waiters = [];
    w.forEach((r) => r());
  }

  async _run(pos) {
    const res = await fetch(this.url, { headers: { Range: `bytes=${pos}-` }, signal: this.ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    this.type = res.headers.get('content-type') || this.type;
    const cr = res.headers.get('content-range');
    const len = Number(res.headers.get('content-length')) || null;
    if (res.status === 206 && cr) {
      const m = /\/(\d+)/.exec(cr);
      this.total = m ? Number(m[1]) : len != null ? pos + len : null;
    } else {
      // Server ignored the range: the body starts at byte 0.
      this.winStart = this.winEnd = this.readPos = 0;
      this.total = len;
    }
    this._pump(res.body.getReader()).catch((e) => {
      if (e.name !== 'AbortError') this.error = e;
      this._notify();
    });
  }

  async _pump(reader) {
    for (;;) {
      while (this.winEnd - this.readPos >= this.max && !this.ctrl.signal.aborted) {
        await new Promise((r) => (this.resume = r));
      }
      if (this.ctrl.signal.aborted) return reader.cancel().catch(() => {});
      const { done, value } = await reader.read();
      if (done) {
        this.done = true;
        this._notify();
        return;
      }
      this.chunks.push({ start: this.winEnd, buf: Buffer.from(value.buffer, value.byteOffset, value.byteLength) });
      this.winEnd += value.byteLength;
      this._trim();
      this._notify();
    }
  }

  _trim() {
    while (this.chunks.length > 1) {
      const c = this.chunks[0];
      if (c.start + c.buf.length >= this.readPos - this.backMax) break;
      this.chunks.shift();
      this.winStart = this.chunks[0].start;
    }
  }

  covers(pos) {
    return !this.error && pos >= this.winStart && pos <= this.winEnd + 2 * MB;
  }

  async read(pos, maxLen) {
    this.lastUsed = Date.now();
    for (;;) {
      if (this.error) throw this.error;
      if (pos < this.winStart) throw new Error('evicted');
      if (pos < this.winEnd) break;
      if (this.done || (this.total != null && pos >= this.total)) return null;
      await new Promise((r) => this.waiters.push(r));
    }
    // find chunk (binary search)
    let lo = 0;
    let hi = this.chunks.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.chunks[mid].start <= pos) lo = mid;
      else hi = mid - 1;
    }
    const c = this.chunks[lo];
    const off = pos - c.start;
    const out = c.buf.subarray(off, Math.min(c.buf.length, off + maxLen));
    this.readPos = pos + out.length;
    if (this.resume) {
      const r = this.resume;
      this.resume = null;
      r();
    }
    this._trim();
    return out;
  }

  destroy() {
    this.ctrl.abort();
    this.chunks = [];
    if (this.resume) this.resume();
    this._notify();
  }

  stats() {
    return {
      aheadBytes: Math.max(0, this.winEnd - this.readPos),
      heldBytes: this.winEnd - this.winStart,
      maxBytes: this.max,
      done: this.done,
    };
  }
}

const windows = new Map(); // url -> Window[]

function pickWindow(url, pos, maxBytes) {
  let list = windows.get(url);
  if (!list) windows.set(url, (list = []));
  let w = list.find((x) => x.covers(pos));
  if (w && w.max !== maxBytes) {
    w.max = maxBytes;
    if (w.resume) w.resume();
  }
  if (!w) {
    w = new Window(url, pos, maxBytes);
    list.push(w);
    list.sort((a, b) => b.lastUsed - a.lastUsed);
    while (list.length > MAX_WINDOWS) list.pop().destroy();
  }
  w.lastUsed = Date.now();
  return w;
}

setInterval(() => {
  const now = Date.now();
  for (const [url, list] of windows) {
    for (const w of [...list]) {
      if (now - w.lastUsed > IDLE_MS) {
        w.destroy();
        list.splice(list.indexOf(w), 1);
      }
    }
    if (!list.length) windows.delete(url);
  }
}, 5000).unref?.();

async function handle(request) {
  const u = new URL(request.url);
  const target = u.searchParams.get('u');
  const maxBytes = Math.max(16, Math.min(8192, Number(u.searchParams.get('mb')) || 256)) * MB;
  const range = /bytes=(\d+)-(\d*)/.exec(request.headers.get('range') || '');
  const start = range ? Number(range[1]) : 0;

  let w = pickWindow(target, start, maxBytes);
  try {
    await w.ready;
  } catch (e) {
    return new Response(String(e.message || e), { status: 502 });
  }
  const total = w.total;
  const end = range && range[2] ? Math.min(Number(range[2]), total - 1) : total != null ? total - 1 : null;
  if (total != null && start >= total) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${total}` } });
  }

  let pos = start;
  const body = new ReadableStream(
    {
      async pull(controller) {
        try {
          if (end != null && pos > end) return controller.close();
          const want = end != null ? Math.min(CHUNK, end - pos + 1) : CHUNK;
          let buf;
          try {
            buf = await w.read(pos, want);
          } catch (e) {
            if (e.message !== 'evicted') throw e;
            w = pickWindow(target, pos, maxBytes);
            await w.ready;
            buf = await w.read(pos, want);
          }
          if (!buf || !buf.length) return controller.close();
          pos += buf.length;
          controller.enqueue(new Uint8Array(buf));
        } catch (e) {
          controller.error(e);
        }
      },
    },
    { highWaterMark: 0 },
  );

  const headers = { 'Content-Type': w.type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
  if (end != null) headers['Content-Length'] = String(end - start + 1);
  if (range && total != null) {
    headers['Content-Range'] = `bytes ${start}-${end}/${total}`;
    return new Response(body, { status: 206, headers });
  }
  return new Response(body, { status: 200, headers });
}

function stats() {
  let best = null;
  for (const list of windows.values()) for (const w of list) if (!best || w.lastUsed > best.lastUsed) best = w;
  return best ? best.stats() : null;
}

function clearAll() {
  for (const list of windows.values()) list.forEach((w) => w.destroy());
  windows.clear();
}

module.exports = { handle, stats, clearAll };
