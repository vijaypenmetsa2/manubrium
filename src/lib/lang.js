// Language preferences → which audio/subtitle tracks to pick when playback starts.

export const LANGS = [
  { code: '', name: 'File default' },
  { code: 'eng', name: 'English', alt: ['en', 'english'] },
  { code: 'spa', name: 'Spanish', alt: ['es', 'spanish', 'español'] },
  { code: 'jpn', name: 'Japanese', alt: ['ja', 'japanese'] },
  { code: 'hin', name: 'Hindi', alt: ['hi', 'hindi'] },
  { code: 'tel', name: 'Telugu', alt: ['te', 'telugu'] },
  { code: 'tam', name: 'Tamil', alt: ['ta', 'tamil'] },
  { code: 'kor', name: 'Korean', alt: ['ko', 'korean'] },
  { code: 'chi', name: 'Chinese', alt: ['zho', 'zh', 'chinese', 'cmn', 'mandarin'] },
  { code: 'fre', name: 'French', alt: ['fra', 'fr', 'french'] },
  { code: 'ger', name: 'German', alt: ['deu', 'de', 'german'] },
  { code: 'ita', name: 'Italian', alt: ['it', 'italian'] },
  { code: 'por', name: 'Portuguese', alt: ['pt', 'portuguese'] },
  { code: 'rus', name: 'Russian', alt: ['ru', 'russian'] },
  { code: 'ara', name: 'Arabic', alt: ['ar', 'arabic'] },
];

export const SUB_MODES = [
  { id: 'always', name: 'Always on' },
  { id: 'smart', name: "Only when audio isn't my language" },
  { id: 'forced', name: 'Forced only (signs & foreign parts)' },
  { id: 'off', name: 'Off' },
];

export const langName = (code) => LANGS.find((l) => l.code === code)?.name || code;

/** Does a stream's language match the preferred code? Checks Language, then the track title. */
export function matches(stream, code) {
  if (!code || !stream) return false;
  const l = LANGS.find((x) => x.code === code);
  const names = [code, ...(l?.alt || [])];
  const lang = (stream.Language || '').toLowerCase();
  if (lang && names.includes(lang)) return true;
  if (lang && lang !== 'und') return false;
  const title = `${stream.DisplayTitle || ''} ${stream.Title || ''}`.toLowerCase();
  return names.some((n) => n.length > 3 && title.includes(n));
}

/**
 * Picks audio + subtitle stream indexes from preferences.
 * Returns { audio, sub } where sub is -1 for "off".
 */
export function pickTracks(source, prefs) {
  const streams = source.MediaStreams || [];
  const audios = streams.filter((s) => s.Type === 'Audio' && !s.IsExternal);
  const subs = streams.filter((s) => s.Type === 'Subtitle');

  let audio = source.DefaultAudioStreamIndex ?? audios[0]?.Index ?? null;
  if (prefs.audioLang) {
    const m = audios.filter((s) => matches(s, prefs.audioLang));
    const best = m.find((s) => s.IsDefault) || m[0];
    if (best) audio = best.Index;
  }
  const audioStream = streams.find((s) => s.Index === audio);

  if (prefs.subMode === 'off') return { audio, sub: -1 };
  if (!prefs.subLang) return { audio, sub: source.DefaultSubtitleStreamIndex ?? -1 };

  // prefer text subtitles (rendered by the app, keeps direct play) over image ones (need burn-in)
  const text = (s) => (s.IsTextSubtitleStream || s.DeliveryMethod === 'External' ? 0 : 1);
  const sdh = (s) => (/sdh|hearing|cc\b/i.test(`${s.Title || ''} ${s.DisplayTitle || ''}`) ? 1 : 0);
  const cand = subs.filter((s) => matches(s, prefs.subLang)).sort((a, b) => text(a) - text(b) || sdh(a) - sdh(b));
  const full = cand.filter((s) => !s.IsForced);
  const forced = cand.filter((s) => s.IsForced);

  let sub = -1;
  if (prefs.subMode === 'always') sub = (full[0] || forced[0])?.Index ?? -1;
  else if (prefs.subMode === 'forced') sub = forced[0]?.Index ?? -1;
  else if (prefs.subMode === 'smart') {
    const audioIsMine = matches(audioStream, prefs.subLang);
    sub = (audioIsMine ? forced[0] : full[0] || forced[0])?.Index ?? -1;
  }
  return { audio, sub };
}
