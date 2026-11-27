import timing from './timing.json';
export {timing};
export const S = Object.fromEntries(timing.shots.map((s) => [s.key, s]));
export const keys = timing.shots.map((s) => s.key);
// cut = midway between the end of one sentence and the start of the next
export const CUTS = keys.map((k, i) => (i === 0 ? 0 : (timing.shots[i - 1].end + timing.shots[i].start) / 2));
export const END = timing.duration;
// time of a fraction f (0..1) of a shot
export const T = (key, f = 0) => S[key].start + (S[key].end - S[key].start) * f;
// word time (same length-weighting the captions use), idx = 0-based word index inside the shot
export function wordT(key, idx) {
  const s = S[key]; const ws = s.text.split(/\s+/);
  const wt = ws.map((w) => w.replace(/[^A-Za-z0-9']/g, '').length + 2);
  const tot = wt.reduce((a, b) => a + b, 0);
  let acc = 0; for (let i = 0; i < Math.min(idx, ws.length); i++) acc += wt[i];
  return s.start + (s.end - s.start) * acc / tot;
}
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const ease = (t, a, b) => { const x = clamp01((t - a) / (b - a)); return x * x * (3 - 2 * x); };
export const backOut = (x) => { x = clamp01(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
