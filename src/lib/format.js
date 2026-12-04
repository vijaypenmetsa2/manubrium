import { TICKS } from '../api/playback.js';

export function runtime(ticks) {
  if (!ticks) return '';
  const m = Math.round(ticks / TICKS / 60);
  const h = Math.floor(m / 60);
  return h ? `${h}h ${m % 60}m` : `${m}m`;
}

export function clock(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const mm = String(m).padStart(h ? 2 : 1, '0');
  return h ? `${h}:${mm}:${String(s).padStart(2, '0')}` : `${mm}:${String(s).padStart(2, '0')}`;
}

export function endsAt(ticks, positionTicks = 0) {
  if (!ticks) return '';
  const d = new Date(Date.now() + (ticks - positionTicks) / 10_000);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function episodeLabel(i) {
  if (i.Type !== 'Episode') return '';
  const s = i.ParentIndexNumber != null ? `S${i.ParentIndexNumber}` : '';
  const e = i.IndexNumber != null ? `E${i.IndexNumber}` : '';
  return `${s}${s && e ? ':' : ''}${e}`;
}

export function progressOf(item) {
  const ud = item.UserData;
  if (!ud) return 0;
  if (ud.PlayedPercentage) return ud.PlayedPercentage;
  if (ud.PlaybackPositionTicks && item.RunTimeTicks) return (ud.PlaybackPositionTicks / item.RunTimeTicks) * 100;
  return 0;
}

export function mediaBadges(item) {
  const src = item.MediaSources?.[0];
  const streams = src?.MediaStreams || item.MediaStreams || [];
  const v = streams.find((s) => s.Type === 'Video');
  const a = streams.find((s) => s.Type === 'Audio' && s.IsDefault) || streams.find((s) => s.Type === 'Audio');
  const out = [];
  if (v) {
    const w = v.Width || 0;
    const h = v.Height || 0;
    if (w >= 3200 || h >= 2000) out.push('4K');
    else if (w >= 1800 || h >= 1000) out.push('1080p');
    else if (w >= 1200 || h >= 700) out.push('720p');
    else if (h) out.push('SD');
    const range = v.VideoRangeType || v.VideoRange;
    if (range && range.startsWith('DOVI')) out.push('Dolby Vision');
    else if (range && range !== 'SDR' && range !== 'Unknown') out.push(range.replace('HDR10Plus', 'HDR10+'));
    if (v.Codec) out.push(v.Codec.toUpperCase().replace('H264', 'H.264').replace('HEVC', 'HEVC'));
  }
  if (a) {
    const ch = a.Channels;
    const layout = ch >= 8 ? '7.1' : ch >= 6 ? '5.1' : ch === 2 ? 'Stereo' : ch === 1 ? 'Mono' : '';
    if (a.Profile && /atmos/i.test(a.Profile + (a.DisplayTitle || ''))) out.push('Atmos');
    out.push([a.Codec?.toUpperCase(), layout].filter(Boolean).join(' '));
  }
  return out.filter(Boolean);
}
