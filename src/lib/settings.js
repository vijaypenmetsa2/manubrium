import { useSyncExternalStore } from 'react';

const KEY = 'manubrium.settings';
const DEFAULTS = {
  maxBitrate: 0, // 0 = unlimited (always prefer direct play)
  mkvDirectPlay: true, // Chromium's demuxer handles Matroska fine
  allowHevc: true,
  allowAv1: true,
  autoplayNext: true,
  autoSkipIntro: false,
  subtitleSize: 100, // percent
  streamBufferMB: 300, // read-ahead buffer; 0 = let the browser decide
  // audio/subtitle language (ISO 639-2; '' = whatever the file marks as default)
  audioLang: 'eng',
  subLang: 'eng',
  subMode: 'always', // always | smart | forced | off
};

let state = { ...DEFAULTS };
try {
  state = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
} catch {
  /* ignore */
}
const subs = new Set();

export const getSettings = () => state;
export function updateSettings(patch) {
  state = { ...state, ...patch };
  localStorage.setItem(KEY, JSON.stringify(state));
  subs.forEach((s) => s());
}
export function useSettings() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => state,
  );
}
