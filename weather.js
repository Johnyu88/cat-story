// 台中天氣：Open-Meteo（免金鑰）。抓不到就回 ok:false，頁面照樣出得來。
import { TAICHUNG } from './astro.js';

const WMO = [
  [[0], '晴朗', '☀️'], [[1], '大致晴朗', '🌤️'], [[2], '局部多雲', '⛅'], [[3], '陰天', '☁️'], [[45, 48], '有霧', '🌫️'],
  [[51, 53, 55, 56, 57], '毛毛雨', '🌦️'], [[61, 63, 65, 66, 67], '下雨', '🌧️'], [[71, 73, 75, 77, 85, 86], '下雪', '❄️'],
  [[80, 81, 82], '陣雨', '🌦️'], [[95, 96, 99], '雷雨', '⛈️'],
];
export const describeCode = (code) => { const w = WMO.find(([codes]) => codes.includes(code)); return w ? { text: w[1], emoji: w[2] } : { text: '天氣不明', emoji: '🌡️' }; };

export const weatherUrl = ({ lat, lng } = TAICHUNG) =>
  `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,wind_speed_10m&timezone=Asia%2FTaipei`;

export function parseWeather(json) {
  const c = json?.current;
  if (!c || typeof c.temperature_2m !== 'number') return { ok: false, 原因: '回應格式不對' };
  return { ok: true, ...describeCode(c.weather_code), temp: c.temperature_2m, feels: c.apparent_temperature, humidity: c.relative_humidity_2m, rain: c.precipitation, wind: c.wind_speed_10m, cloud: c.cloud_cover, time: c.time };
}

export async function fetchWeather({ fetchImpl = globalThis.fetch, retries = 3, wait = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  let why = '';
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetchImpl(weatherUrl(), { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const w = parseWeather(await res.json());
      if (w.ok) return w;
      why = w.原因;
    } catch (e) { why = String(e.message || e); }
    if (i < retries - 1) await wait(1500 * (i + 1));
  }
  return { ok: false, 原因: why };
}
