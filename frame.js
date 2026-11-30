// 逐幀合成：frameAt(時間, 當天12個時辰的行為, 角落) → 這一刻貓的位置與姿態。純函式，不用亂數、不讀時鐘：
// 同一個時間永遠得到同一幀（可測、可重播）。時辰的行為與依據來自預先算好的資料；
// 這裡只做「呈現」：時辰交界漸變、呼吸、尾巴、眨眼、巡視路線（助理暫定的動畫）。
const CORNER = { 南邊: [22, 86], 北邊: [22, 18], 東邊: [86, 78], 西邊: [14, 78], 東南: [84, 88], 西南: [14, 88], 東北: [86, 16], 西北: [14, 16] };
const SPOT = { 吃: [88, 60], 窗邊: [50, 16], 張望: [50, 18], 找主人: [14, 50], 玩: [60, 46] };
const BLEND_MS = 8 * 60e3; // 交界前後各 8 分鐘漸變
const ss = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

/** 台北時間：從 UTC 毫秒取得 { dayKey, idx, intoMs, sliceMs }（23 點起算隔天子時，與引擎切片一致）。 */
export function sliceClock(tMs) {
  const l = tMs + 8 * 3600e3, dayMs = ((l % 864e5) + 864e5) % 864e5, shifted = (dayMs + 3600e3) % 864e5; // 把 23:00 當 0 點起算
  const idx = Math.floor(shifted / 7200e3), d = new Date(l + (dayMs >= 23 * 3600e3 ? 864e5 : 0));
  return { dayKey: d.toISOString().slice(0, 10), idx, intoMs: shifted - idx * 7200e3, sliceMs: 7200e3 };
}

function target(h, idx, dayKey, corner, tMs) {
  const home = CORNER[corner] || CORNER.南邊;
  if (h.asleep || h.b === '舔毛' || h.b === '不安') return { xy: home, moving: false };
  if (h.b === '巡視') { const s = hash(dayKey + idx) * 6.28, t = tMs / 1000 / 40; // 約 40 秒一圈，慢慢逛
    return { xy: [50 + 30 * Math.sin(t + s), 50 + 24 * Math.sin(1.7 * t + s * 2)], moving: true }; }
  return { xy: SPOT[h.b] || home, moving: false };
}

export function frameAt(tMs, hours, corner) {
  const { dayKey, idx, intoMs, sliceMs } = sliceClock(tMs), cur = hours[idx], nextIdx = (idx + 1) % 12, next = hours[nextIdx];
  const nextKey = nextIdx === 0 ? sliceClock(tMs + sliceMs).dayKey : dayKey; // 跨日時下一個時辰屬於隔天（行為沿用，路線種子用隔天）
  const toEnd = sliceMs - intoMs; // 交界前慢慢轉向下一個（走到一半），交界後再走完
  const a = target(cur, idx, dayKey, corner, tMs).xy, b = target(next, nextIdx, nextKey, corner, tMs).xy;
  const prev = hours[(idx + 11) % 12], pa = target(prev, (idx + 11) % 12, dayKey, corner, tMs).xy;
  let xy = a;
  if (toEnd < BLEND_MS) { const k = ss(1 - toEnd / BLEND_MS) * 0.5; xy = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }
  else if (intoMs < BLEND_MS) { const k = 0.5 + ss(intoMs / BLEND_MS) * 0.5; xy = [lerp(pa[0], a[0], k), lerp(pa[1], a[1], k)]; }
  const sleeping = cur.asleep, sec = tMs / 1000, br = sleeping ? 0.22 : 0.45;
  const blinkPhase = (sec + hash(dayKey) * 3.8) % 3.8;
  // 睡著時的抽動（耳朵、腳爪、尾巴尖）：由時間決定，不用亂數。平常約每 40 秒一次；做夢的時辰約每 9 秒一次，每次約 1.2 秒。
  const dreaming = sleeping && !!cur.dream, period = dreaming ? 9 : 40, ph = (sec + hash(dayKey + idx) * period) % period;
  return {
    dayKey, idx, dreaming, twitch: sleeping && ph < 1.2 ? +Math.sin((ph / 1.2) * Math.PI).toFixed(3) : 0, 行為: cur.b, 下一個: next.b, asleep: sleeping, x: +xy[0].toFixed(2), y: +xy[1].toFixed(2),
    scale: +(1 + 0.025 * Math.sin(sec * 6.2832 * br)).toFixed(4),
    tilt: sleeping ? 0 : +(3 * Math.sin(sec * 1.3)).toFixed(2), // 尾巴／身體微晃
    eyesOpen: !sleeping && blinkPhase > 0.14,
  };
}
