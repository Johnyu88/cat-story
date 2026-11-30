// 太陽、月亮高度（地平高度，單位：度）。純數學，不連網。
// 公式取自 SunCalc 的簡化天文算法（Meeus《Astronomical Algorithms》的低精度版）：
// 太陽約 ±0.1°、月亮約 ±0.5°（月亮沒做視差修正），足夠網站顯示。
const rad = Math.PI / 180, dayMs = 86400000, J1970 = 2440588, J2000 = 2451545, E = rad * 23.4397;
const toDays = (date) => date.valueOf() / dayMs - 0.5 + J1970 - J2000;
const rightAscension = (l, b) => Math.atan2(Math.sin(l) * Math.cos(E) - Math.tan(b) * Math.sin(E), Math.cos(l));
const declination = (l, b) => Math.asin(Math.sin(b) * Math.cos(E) + Math.cos(b) * Math.sin(E) * Math.sin(l));
const altitudeOf = (H, phi, dec) => Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
const siderealTime = (d, lw) => rad * (280.16 + 360.9856235 * d) - lw;

function sunCoords(d) {
  const M = rad * (357.5291 + 0.98560028 * d);
  const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + rad * 102.9372 + Math.PI;
  return { dec: declination(L, 0), ra: rightAscension(L, 0) };
}
function moonCoords(d) {
  const L = rad * (218.316 + 13.176396 * d), M = rad * (134.963 + 13.064993 * d), F = rad * (93.272 + 13.22935 * d);
  const l = L + rad * 6.289 * Math.sin(M), b = rad * 5.128 * Math.sin(F);
  return { ra: rightAscension(l, b), dec: declination(l, b), dist: 385001 - 20905 * Math.cos(M) };
}

export function sunAltitude(date, lat, lng) {
  const d = toDays(date), c = sunCoords(d);
  return altitudeOf(siderealTime(d, rad * -lng) - c.ra, rad * lat, c.dec) / rad;
}
export function moonAltitude(date, lat, lng) {
  const d = toDays(date), c = moonCoords(d);
  let h = altitudeOf(siderealTime(d, rad * -lng) - c.ra, rad * lat, c.dec);
  h += rad * 0.017 / Math.tan(h + rad * 10.26 / (h + rad * 5.1)); // 大氣折射修正
  return h / rad;
}
/** 方位角（羅盤度數：0 北、90 東、180 南、270 西）。公式同 SunCalc：從南量起、向西為正，再加 180°。 */
const azimuthOf = (H, phi, dec) => ((Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) / rad + 180) % 360 + 360) % 360;
export function sunAzimuth(date, lat, lng) { const d = toDays(date), c = sunCoords(d); return azimuthOf(siderealTime(d, rad * -lng) - c.ra, rad * lat, c.dec); }
export function moonAzimuth(date, lat, lng) { const d = toDays(date), c = moonCoords(d); return azimuthOf(siderealTime(d, rad * -lng) - c.ra, rad * lat, c.dec); }
/** 月相：fraction＝被照亮的比例 0–1；phase＝0 新月、0.25 上弦、0.5 滿月、0.75 下弦。 */
export function moonPhase(date) {
  const d = toDays(date), s = sunCoords(d), m = moonCoords(d), sdist = 149598000;
  const phi = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
  const inc = Math.atan2(sdist * Math.sin(phi), m.dist - sdist * Math.cos(phi));
  const angle = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - m.ra), Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra));
  return { fraction: (1 + Math.cos(inc)) / 2, phase: 0.5 + (0.5 * inc * (angle < 0 ? -1 : 1)) / Math.PI };
}
const PHASES = [['🌑', '新月'], ['🌒', '眉月'], ['🌓', '上弦月'], ['🌔', '盈凸月'], ['🌕', '滿月'], ['🌖', '虧凸月'], ['🌗', '下弦月'], ['🌘', '殘月']];
export const phaseName = (phase) => PHASES[Math.round(phase * 8) % 8];
export const TAICHUNG = { name: '台中', lat: 24.1477, lng: 120.6736 };
