// 建置用的狀態組裝（不依賴貓行為規則：貓的 12 句由呼叫者的 linesOf 提供）。私有版用 dayLines，公開版用預先算好的 lines。
import { sunAltitude, moonAltitude, moonPhase, phaseName, TAICHUNG } from './astro.js';
import { pick, } from './pick.js';
import { WHEN, RANGE, shichenIndex } from './shichen.js';
const pad = (n) => String(n).padStart(2, '0');

export function buildState({ data, now, weather, linesOf }) {
  let p = pick(data, now);
  const cat = data.cat;
  // 故事資料缺了（例如超過 data.to）：時鐘、太陽月亮、天氣照出，故事欄寫「還沒寫好」，不讓整個網站壞掉。
  const story = !p.missing;
  if (!story) {
    const blank = { diary: `${cat}今天窩在家裡，故事還沒寫好。`, mood: '窩在家裡。', energy: 3, hours: Array(12).fill(0), big: [], e: {} };
    p = { today: blank, slice: blank, idx: shichenIndex(p.tp.hour), tp: p.tp, todayKey: 'blank', sliceKey: 'blank' };
  }
  const { tp } = p;
  const hours = linesOf(cat, p.today, p.todayKey);
  const hl = tp.hour === 23 ? linesOf(cat, p.slice, p.sliceKey)[0] : hours[p.idx];
  const [emoji, phaseLabel] = phaseName(moonPhase(now).phase);
  const sa = sunAltitude(now, TAICHUNG.lat, TAICHUNG.lng), ma = moonAltitude(now, TAICHUNG.lat, TAICHUNG.lng), mp = moonPhase(now);
  const wk = ['日', '一', '二', '三', '四', '五', '六'][new Date(Date.UTC(tp.y, tp.m - 1, tp.d)).getUTCDay()];
  return {
    story, cat, updatedAt: now.toISOString(), updatedLabel: `${tp.y}/${pad(tp.m)}/${pad(tp.d)} ${pad(tp.hour)}:${pad(tp.minute)}（台北）`,
    taipeiDate: `${tp.y}年${tp.m}月${tp.d}日 星期${wk}`, taipeiClock: `${pad(tp.hour)}:${pad(tp.minute)}:00`,
    hour: { index: p.idx, when: WHEN[p.idx], range: RANGE[p.idx], behavior: hl.behavior, emoji: hl.emoji, text: hl.text, why: hl.why, src: hl.src, big: hl.big, dream: hl.dream },
    hours, diary: p.today.diary, mood: p.today.mood, energy: p.today.energy,
    sun: { altitude: +sa.toFixed(2), up: sa > 0 },
    moon: { altitude: +ma.toFixed(2), up: ma > 0, phase: +mp.phase.toFixed(3), phaseName: phaseLabel, emoji, illumination: +mp.fraction.toFixed(3) },
    pet: p.today.e && p.today.e.m ? { mood: p.today.e.m, appetite: p.today.e.a, stickiness: p.today.e.s, energy: p.today.energy, corner: p.today.e.c } : null,
    weather,
    location: TAICHUNG.name,
  };
}


// 給 App 讀的精簡版（英文鍵、中文內容）
export const publicState = (s) => ({ updatedAt: s.updatedAt, story: s.story, cat: s.cat, location: s.location, hour: s.hour, diary: s.diary, mood: s.mood, energy: s.energy, sun: s.sun, moon: s.moon, weather: s.weather, pet: s.pet });
