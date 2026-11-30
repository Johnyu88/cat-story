// 小貓故事網站建置：node build.mjs [--out dist] [--now ISO] [--no-weather]
// 貓的每時辰文字是預先算好的 data/cat-public.json；太陽月亮高度現場算，台中天氣抓 Open-Meteo。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchWeather } from './weather.js';
import { renderPage } from './render.js';
import { buildState, publicState } from './state.js';
import { WHEN } from './shichen.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const blank = () => Array.from({ length: 12 }, (_, i) => ({ idx: i, when: WHEN[i], behavior: '睡', emoji: '💤', text: `${WHEN[i]}，牠窩著。`, why: [], src: [], big: false, asleep: false }));
const linesOf = (_n, day) => day.lines || blank();

const args = process.argv.slice(2);
const get = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const out = path.resolve(get('out', 'dist')), now = get('now') ? new Date(get('now')) : new Date();
const data = JSON.parse(fs.readFileSync(path.join(here, 'data/cat-public.json'), 'utf8'));
const weather = args.includes('--no-weather') ? { ok: false, 原因: '略過' } : await fetchWeather();
const state = buildState({ data, now, weather, linesOf });
const logFile = path.join(here, 'data/cat-log.json');
state.log = (fs.existsSync(logFile) ? JSON.parse(fs.readFileSync(logFile, 'utf8')) : []).slice(-24).reverse();
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), renderPage(state));
fs.writeFileSync(path.join(out, 'state.json'), JSON.stringify(publicState(state), null, 1));
fs.copyFileSync(path.join(here, 'astro.js'), path.join(out, 'astro.js'));
fs.copyFileSync(path.join(here, 'frame.js'), path.join(out, 'frame.js'));
fs.copyFileSync(path.join(here, 'room3d.js'), path.join(out, 'room3d.js'));
fs.copyFileSync(path.join(here, 'three.module.js'), path.join(out, 'three.module.js'));
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log(`已建置 ${out}｜${state.updatedLabel}｜${state.hour.text}｜天氣 ${weather.ok ? weather.text + ' ' + weather.temp + '°C' : '抓不到（' + weather.原因 + '）'}`);
