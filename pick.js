// 台北時間（UTC+8，無夏令）→ 該用哪一天、哪一個時辰的資料。
import { shichenIndex } from './shichen.js';
const pad = (n) => String(n).padStart(2, '0');
export function taipei(date) {
  const t = new Date(date.valueOf() + 8 * 3600000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), hour: t.getUTCHours(), minute: t.getUTCMinutes() };
}
export const dayKey = ({ y, m, d }) => `${y}-${pad(m)}-${pad(d)}`;
const nextDay = ({ y, m, d }) => { const t = new Date(Date.UTC(y, m - 1, d + 1)); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };

/** 回傳 { today, slice, idx, tp }：today＝今天的資料（日記、心情）；slice＝這個時辰用的那一天（23 點用隔天的子時）。 */
export function pick(data, date) {
  const tp = taipei(date), todayKey = dayKey(tp), idx = shichenIndex(tp.hour);
  const today = data.days[todayKey];
  if (!today) return { missing: true, 原因: `資料只到 ${data.to}，沒有 ${todayKey}；請重跑 site/make-slices.mjs`, tp };
  const sliceKey = tp.hour === 23 ? dayKey(nextDay(tp)) : todayKey;
  const slice = data.days[sliceKey] || today;
  return { today, slice, idx, tp, todayKey, sliceKey };
}
