// 把狀態組成一頁靜態 HTML（單檔，樣式與時鐘腳本都內嵌；太陽月亮高度另用 astro.js 在瀏覽器即時更新）。
import { SHICHEN, RANGE } from './shichen.js';
import { TAICHUNG } from './astro.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sign = (n) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}°`;
const pct = (alt) => Math.max(0, Math.min(100, ((alt + 90) / 180) * 100)).toFixed(1);

const pips = (n, max) => '●'.repeat(n) + '<i>' + '○'.repeat(Math.max(0, max - n)) + '</i>';
const MOODE = { 好動: '😸', 煩躁: '😾', 退縮: '🙈', 警覺: '🙀' };
export function renderPage(s) {
  const wx = s.weather;
  const weather = wx.ok
    ? `<div class="big">${wx.emoji} ${wx.temp.toFixed(1)}°C</div><div>${esc(wx.text)}，體感 ${wx.feels.toFixed(1)}°C</div><div class="sub">濕度 ${wx.humidity}%　風速 ${wx.wind} km/h　雲量 ${wx.cloud}%</div>`
    : `<div class="big">🌡️ —</div><div class="sub">天氣暫時抓不到，下次更新再試</div>`;
  const list = s.hours.map((h, i) => `<li data-i="${i}" data-when="${esc(h.when)}" data-range="${esc(RANGE[i])}" data-big="${h.big ? 1 : 0}" data-b="${esc(h.behavior)}" data-asleep="${h.asleep ? 1 : 0}" data-text="${esc(h.text)}" data-emoji="${esc(h.emoji)}"${h.dream ? ` data-dream="${esc(JSON.stringify({ scenes: h.dream.scenes, why: h.dream.why }))}"` : ''} data-why="${esc(JSON.stringify(h.why))}" class="${i === s.hour.index ? 'now' : ''}"><b>${esc(SHICHEN_LABEL[i])}</b> ${esc(h.emoji)} ${esc(h.text)}${h.big ? ' ⭐' : ''}</li>`).join('');
  return `<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(s.cat)}的一天</title>
<style>
:root{--bg:#fff6e9;--card:#fffdf8;--ink:#5b4636;--sub:#9a8472;--pink:#ffb8c6;--peach:#ffd9a8;--mint:#bfe8d5;--sky:#bfdcf5;--line:#f0e2cf}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif;line-height:1.6}
main{max-width:560px;margin:0 auto;padding:20px 16px 48px}h1{font-size:22px;margin:4px 0 2px;text-align:center}.date{text-align:center;color:var(--sub);font-size:14px;margin-bottom:12px}
.card{background:var(--card);border:2px solid var(--line);border-radius:22px;padding:16px 18px;margin:14px 0;box-shadow:0 3px 0 var(--line)}
.clock{display:flex;flex-direction:column;align-items:center}.digital{font-size:30px;font-weight:700;letter-spacing:2px;margin-top:4px}
.bubble{position:relative;background:var(--peach);border-radius:20px;padding:14px 16px;font-size:17px}.bubble:before{content:"";position:absolute;top:-10px;left:36px;border:10px solid transparent;border-bottom-color:var(--peach);border-top:0}
.tag{display:inline-block;font-size:12px;background:var(--pink);border-radius:999px;padding:1px 10px;margin-bottom:6px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.grid .card{margin:0}.big{font-size:26px;font-weight:700}.sub{color:var(--sub);font-size:13px}
.bar{position:relative;height:10px;border-radius:999px;background:linear-gradient(90deg,#3d4a73,#8aa6d6 50%,#ffe38a);margin:10px 0 2px}.bar i{position:absolute;top:-4px;width:6px;height:18px;border-radius:3px;background:var(--ink);transform:translateX(-3px)}
.bar:after{content:"";position:absolute;left:50%;top:-3px;width:1px;height:16px;background:#ffffff99}
details summary{cursor:pointer;font-weight:700}.why{margin-top:10px;font-size:13px;color:var(--sub)}.why summary{font-weight:400}.why li{padding:3px 0;border-radius:0}.why li.now{background:none}ul{padding-left:0;list-style:none;margin:10px 0 0}li{padding:6px 10px;border-radius:12px}li.now{background:var(--mint)}
body{background:linear-gradient(180deg,var(--sky1,#fff6e9),var(--sky2,#fff6e9));background-attachment:fixed;transition:background 2s}
#stars{position:fixed;inset:0;pointer-events:none;opacity:var(--stars,0);transition:opacity 2s;background-image:radial-gradient(2px 2px at 12% 18%,#fff 50%,transparent),radial-gradient(1.5px 1.5px at 30% 8%,#fff 50%,transparent),radial-gradient(2px 2px at 55% 22%,#fff 50%,transparent),radial-gradient(1.5px 1.5px at 78% 12%,#fff 50%,transparent),radial-gradient(2px 2px at 90% 30%,#fff 50%,transparent),radial-gradient(1.5px 1.5px at 6% 46%,#fff 50%,transparent),radial-gradient(2px 2px at 68% 40%,#fff 50%,transparent)}
main{position:relative}#clock{cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}#clock.pet{animation:pet .4s}@keyframes pet{40%{transform:scale(1.06) rotate(-2deg)}}
#ec{display:none}.sleep #eo{display:none}.sleep #ec{display:block}.blink #eo{transform:scaleY(.1);transform-origin:100px 92px}#eo{transition:transform .08s}
.heart{position:fixed;font-size:26px;pointer-events:none;animation:up 1.1s ease-out forwards}@keyframes up{to{transform:translateY(-70px);opacity:0}}
.strip{display:flex;gap:3px;margin-top:10px}.strip button{flex:1;border:0;background:var(--line);border-radius:10px;padding:5px 0;font-size:16px;cursor:pointer}.strip button.now{background:var(--mint);outline:2px solid var(--ink)}.strip small{display:block;font-size:9px;color:var(--sub)}
.pets{color:var(--sub);font-size:12px;text-align:center;margin-top:4px;min-height:18px}
body.night h1,body.night .date,body.night footer,body.night footer a{color:#f6ecdc}.scene-card{padding:12px}.room{position:relative;height:300px;border-radius:18px;border:3px solid #d9b98f;background:repeating-conic-gradient(#f3dcb8 0 25%,#f8e8cc 0 50%) 0 0/60px 60px;overflow:hidden}
.dreambubble{position:absolute;left:10px;top:10px;max-width:62%;z-index:3;background:#fffd;border-radius:18px;padding:8px 12px;font-size:13px;line-height:1.5;box-shadow:0 2px 8px #0002;pointer-events:none}.dreambubble[hidden]{display:none}.live{display:inline-block;color:#e23b4e;font-weight:700;font-size:12px;margin-right:4px;animation:blink 1.4s steps(2) infinite}@keyframes blink{50%{opacity:.25}}.dreamlist{list-style:none;padding:0;margin:8px 0 0}.dreamlist li{padding:4px 0;opacity:.45}.dreamlist li.cur{opacity:1;font-weight:600}.room canvas{position:absolute;inset:0;width:100%;height:100%;display:none}.room.r3d{background:none}.room.r3d canvas{display:block}.room.r3d .spot,.room.r3d .catball{display:none}.logl{list-style:none;padding:0;margin:6px 0 0}.logl>li{padding:8px 0;border-top:1px solid rgba(91,70,54,.15)}.logl small{opacity:.6}.spot{position:absolute;transform:translate(-50%,-50%);font-size:28px;opacity:.9}.spot.bed span{font-size:34px;opacity:.6}.spot.act{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}.spot.act:active span{transform:scale(1.25)}.spot span{display:inline-block;transition:transform .15s}.spot .n{position:absolute;left:100%;top:-6px;font-size:11px;background:#fff9;border-radius:8px;padding:0 5px;color:#8a6d4f;white-space:nowrap}.compass{position:absolute;top:6px;left:8px;font-size:11px;color:#a88a67;background:#fff8;border-radius:8px;padding:0 6px}
.catball{position:absolute;width:76px;height:76px;transform:translate(-50%,-50%);transition:left 2.8s ease-in-out,top 2.8s ease-in-out;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;filter:drop-shadow(0 6px 0 #0002)}
.catball svg{display:block;animation:breathe 3.2s ease-in-out infinite}.catball.awake svg{animation:hop 1.6s ease-in-out infinite}.catball.pet svg{animation:pet .4s}
@keyframes breathe{50%{transform:scale(1.05,.97)}}@keyframes hop{40%{transform:translateY(-6px)}}
.head{position:absolute;left:50%;top:-26px;transform:translateX(-50%);font-size:22px;animation:bob 2s ease-in-out infinite;white-space:nowrap}@keyframes bob{50%{transform:translate(-50%,-4px)}}
#cclosed{display:none}.catball.asleep #ceyes{display:none}.catball.asleep #cclosed{display:block}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;margin-top:10px;font-size:14px}.stats div{display:flex;justify-content:space-between;align-items:center}.pip{letter-spacing:1px;color:#ff8aa0}.pip i{font-style:normal;color:#e2d3bd}
footer{text-align:center;color:var(--sub);font-size:12px;margin-top:18px}
</style></head><body><div id="stars"></div><main>
<h1>🐾 ${esc(s.cat)}的一天</h1><div class="date" id="date">${esc(s.taipeiDate)}</div>
<div class="card scene-card"><div class="room" id="room"><canvas id="room3d"></canvas><div class="dreambubble" id="dreambubble" hidden></div>
<div class="spot window" style="left:50%;top:7%"><span>🪟</span></div>
<div class="spot door" style="left:8%;top:50%"><span>🚪</span></div>
<div class="spot bowl act" id="bowl" role="button" aria-label="餵牠" tabindex="0" style="left:88%;top:60%"><span>🍽️</span></div>
<div class="spot toy act" id="toy" role="button" aria-label="陪牠玩" tabindex="0" style="left:62%;top:42%"><span>🧶</span></div>
<div class="spot bed" id="bed"><span>🧺</span></div>
<div id="cat" class="catball" role="button" aria-label="小黑（點一下摸摸）" tabindex="0"><div id="head" class="head">💤</div>
<svg viewBox="-40 -40 80 80" width="76" height="76"><g id="fuzz" stroke="#8a5e36" stroke-width="3" stroke-linecap="round"></g><circle r="25" fill="#b88555"/><g stroke="#5a3b22" stroke-width="3" stroke-linecap="round" fill="none"><path d="M0 -25 L0 -14"/><path d="M-7 -24 L-6 -15"/><path d="M7 -24 L6 -15"/><path d="M-25 3 L-16 4"/><path d="M-23 11 L-15 10"/><path d="M25 3 L16 4"/><path d="M23 11 L15 10"/></g><polygon points="-20,-14 -22,-32 -6,-21" fill="#b88555"/><polygon points="20,-14 22,-32 6,-21" fill="#b88555"/><polygon points="-18,-18 -19,-27 -10,-21" fill="#ffb8c6"/><polygon points="18,-18 19,-27 10,-21" fill="#ffb8c6"/>
<g id="ceyes"><circle cx="-9" cy="-2" r="4.5" fill="#e8d36a"/><circle cx="9" cy="-2" r="4.5" fill="#e8d36a"/><circle cx="-9" cy="-2" r="2" fill="#2c211c"/><circle cx="9" cy="-2" r="2" fill="#2c211c"/></g>
<g id="cclosed" fill="none" stroke="#5a3b22" stroke-width="2.5" stroke-linecap="round"><path d="M-14 -2 Q-9 3 -4 -2"/><path d="M4 -2 Q9 3 14 -2"/></g>
<path d="M-3 6 L0 9 L3 6 Z" fill="#ffb8c6"/></svg></div>
<div class="compass">北</div></div>
<div class="stats" id="stats">${s.pet ? `<div><span>⚡ 精力</span><span class="pip">${pips(s.pet.energy, 5)}</span></div><div><span>${MOODE[s.pet.mood] || '🐱'} 心情</span><b>${esc(s.pet.mood)}</b></div><div><span>🍽️ 食慾</span><span class="pip">${pips(s.pet.appetite + 1, 3)}</span></div><div><span>💕 黏人</span><span class="pip">${pips(s.pet.stickiness + 1, 3)}</span></div>` : ''}</div>
<div class="sub" style="text-align:center;margin-top:6px">點牠摸摸、點 🍽️ 餵食、點 🧶 陪玩</div></div>
<div class="card"><span class="tag" id="tag">${esc(s.hour.when)}　${esc(s.hour.range)} 點${s.hour.big ? '　⭐ 今天容易有事的時段' : ''}</span><div class="bubble" id="now-text">${esc(s.hour.emoji)} ${esc(s.hour.text)}</div><div class="strip" id="strip">${s.hours.map((h, i) => `<button data-i="${i}" title="${esc(h.when)}">${esc(h.emoji)}<small>${esc(SHICHEN[i])}</small></button>`).join('')}</div><details class="why"><summary>為什麼是這樣？</summary><ul id="why">${s.hour.why.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></details></div>
<div class="card clock">
<svg id="clock" viewBox="0 0 200 200" width="220" height="220" role="button" aria-label="貓咪時鐘（點一下摸摸牠）" tabindex="0">
<polygon points="38,56 46,10 86,36" fill="#ffd9a8" stroke="#5b4636" stroke-width="4" stroke-linejoin="round"/><polygon points="162,56 154,10 114,36" fill="#ffd9a8" stroke="#5b4636" stroke-width="4" stroke-linejoin="round"/>
<polygon points="48,48 51,22 71,38" fill="#ffb8c6"/><polygon points="152,48 149,22 129,38" fill="#ffb8c6"/>
<circle cx="100" cy="108" r="84" fill="#fffdf8" stroke="#5b4636" stroke-width="4"/>
<g id="ticks"></g>
<g id="eo" class="eyes" fill="#5b4636"><circle id="e1" cx="74" cy="92" r="6"/><circle id="e2" cx="126" cy="92" r="6"/></g><g id="ec" fill="none" stroke="#5b4636" stroke-width="3.5" stroke-linecap="round"><path d="M66 92 Q74 99 82 92"/><path d="M118 92 Q126 99 134 92"/></g><circle cx="100" cy="108" r="4" fill="#ffb8c6"/>
<g stroke="#5b4636" stroke-width="2" stroke-linecap="round" opacity=".55"><path d="M60 116 L34 110"/><path d="M60 124 L34 128"/><path d="M140 116 L166 110"/><path d="M140 124 L166 128"/></g>
<line id="hh" x1="100" y1="108" x2="100" y2="68" stroke="#5b4636" stroke-width="7" stroke-linecap="round"/>
<line id="mm" x1="100" y1="108" x2="100" y2="48" stroke="#5b4636" stroke-width="5" stroke-linecap="round"/>
<line id="ss" x1="100" y1="116" x2="100" y2="44" stroke="#ff8aa0" stroke-width="2.5" stroke-linecap="round"/><circle cx="100" cy="108" r="6" fill="#ff8aa0"/>
</svg><div class="digital" id="digital">${esc(s.taipeiClock)}</div><div class="sub">台北時間</div><div class="pets" id="pets">點點牠的臉，摸摸看</div></div>
<div class="grid">
<div class="card"><div class="sub">☀️ 太陽高度</div><div class="big" id="sun-alt">${sign(s.sun.altitude)}</div><div class="bar"><i id="sun-bar" style="left:${pct(s.sun.altitude)}%"></i></div><div class="sub" id="sun-note">${s.sun.up ? '在地平線上' : '在地平線下'}</div></div>
<div class="card"><div class="sub"><span id="moon-emoji">${s.moon.emoji}</span> 月亮高度（<span id="moon-name">${esc(s.moon.phaseName)}</span>）</div><div class="big" id="moon-alt">${sign(s.moon.altitude)}</div><div class="bar"><i id="moon-bar" style="left:${pct(s.moon.altitude)}%"></i></div><div class="sub" id="moon-note">${s.moon.up ? '在地平線上' : '在地平線下'}　亮 ${(s.moon.illumination * 100).toFixed(0)}%</div></div>
</div>
<div class="card" id="window"><div class="sub">🪟 窗外</div><p id="win-text" style="margin:6px 0"></p><details class="why"><summary>為什麼是這樣？</summary><ul id="win-why"></ul></details></div>
<div class="card"><div class="sub">📍 ${esc(TAICHUNG.name)}天氣</div>${weather}</div>
<div class="card"><div class="sub">📖 今天的日記</div><p>${esc(s.diary)}</p><details><summary>今天的十二段時光</summary><ul>${list}</ul></details></div>
<div class="card" id="dreamcard"><div class="sub"><span class="live">● LIVE</span> 夢境直播</div><div id="dream-body">牠醒著。</div><details class="why" id="dream-whybox" hidden><summary>為什麼是這樣的夢？</summary><ul id="dream-why"></ul></details></div>
<div class="card"><div class="sub">📜 牠的日誌（已經發生的）</div>${(s.log || []).length ? `<ul class="logl">${s.log.map((e) => `<li>${e.t === '生' ? '🐾 <b>出生</b>　' : ''}<small>${esc(e.日)} ${esc(e.時辰)}時</small><br>${esc(e.emoji)} ${esc(e.text)}${e.big ? ' ⭐' : ''}<details class="why"><summary>為什麼？</summary><ul>${(e.why || []).map((w) => `<li>${esc(w)}</li>`).join('')}</ul></details></li>`).join('')}</ul>` : '<p class="sub">還沒有紀錄。</p>'}</div>
<footer>每兩小時更新一次 · 更新於 ${esc(s.updatedLabel)} · 這隻貓是虛構的 · <a href="state.json">state.json</a></footer>
</main>
<script>window.PET=${JSON.stringify(s.pet || { corner: '南邊', mood: '', appetite: 1, stickiness: 1, energy: 3 })};window.DAYKEY=${JSON.stringify(s.taipeiDate)};window.WX=${JSON.stringify(wx.ok?{t:wx.temp,x:wx.text,r:/雨|雷|毛毛/.test(wx.text),c:wx.cloud}:null)};</script>
<script type="module">
import { frameAt } from './frame.js';
import { sunAltitude, moonAltitude, sunAzimuth, moonAzimuth, moonPhase, phaseName, TAICHUNG } from './astro.js';
const $ = (id) => document.getElementById(id);
const ticks = $('ticks'); for (let i = 0; i < 12; i++) { const a = (i * 30 * Math.PI) / 180, r1 = i % 3 ? 74 : 70, r2 = 78; ticks.insertAdjacentHTML('beforeend', '<line x1="' + (100 + r1 * Math.sin(a)) + '" y1="' + (108 - r1 * Math.cos(a)) + '" x2="' + (100 + r2 * Math.sin(a)) + '" y2="' + (108 - r2 * Math.cos(a)) + '" stroke="#5b4636" stroke-width="' + (i % 3 ? 2 : 4) + '" stroke-linecap="round"/>'); }
const fmt = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit', year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
const sg = (n) => (n >= 0 ? '+' : '') + n.toFixed(1) + '°', pc = (a) => Math.max(0, Math.min(100, (a + 90) / 1.8)).toFixed(1) + '%';
function tick() {
  const parts = Object.fromEntries(fmt.formatToParts(new Date()).map((p) => [p.type, p.value]));
  const h = +parts.hour % 24, m = +parts.minute, s = +parts.second;
  $('hh').setAttribute('transform', 'rotate(' + ((h % 12) * 30 + m * 0.5) + ' 100 108)'); $('mm').setAttribute('transform', 'rotate(' + (m * 6 + s * 0.1) + ' 100 108)'); $('ss').setAttribute('transform', 'rotate(' + s * 6 + ' 100 108)');
  cat(h); dreamLive(h, m, s); $('digital').textContent = parts.hour + ':' + parts.minute + ':' + parts.second; $('date').textContent = parts.year + '年' + parts.month + parts.day + '日 ' + parts.weekday;
}
// 貓文字跟著時辰換（兩次建置之間也會變）；23 點算子時
const slot = (h) => (h === 23 ? 0 : Math.floor((h + 1) / 2) % 12);
function cat(h) {
  const li = document.querySelector('li[data-i="' + slot(h) + '"]'); if (!li || li.classList.contains('now') && li.dataset.shown) return;
  document.querySelectorAll('li.now').forEach((x) => x.classList.remove('now')); li.classList.add('now'); li.dataset.shown = '1';
  cur = { b: li.dataset.b, asleep: li.dataset.asleep === '1', emoji: li.dataset.emoji }; scene(); $('clock').classList.toggle('sleep', cur.asleep); document.querySelectorAll('#strip button').forEach((b) => b.classList.toggle('now', +b.dataset.i === +li.dataset.i)); win();
  $('now-text').textContent = li.dataset.emoji + ' ' + li.dataset.text; $('why').innerHTML = ''; for (const w of JSON.parse(li.dataset.why)) { const x = document.createElement('li'); x.textContent = w; $('why').appendChild(x); } $('tag').textContent = li.dataset.when + '　' + li.dataset.range + ' 點' + (li.dataset.big === '1' ? '　⭐ 今天容易有事的時段' : '');
}
// 夢境直播：時辰走到哪一幕才顯示到哪一幕（不預告後面）。沒有夢的事件就不編夢。
let dreamKey = '';
function dreamLive(h, m, s) {
  const i = slot(h), li = document.querySelector('li[data-i="' + i + '"]'); if (!li) return;
  const p = (((h * 60 + m + 60) % 1440) % 120 + s / 60) / 120, k = Math.min(2, Math.floor(p * 3)), asleep = li.dataset.asleep === '1', dd = li.dataset.dream ? JSON.parse(li.dataset.dream) : null;
  const key = i + '|' + (asleep ? (dd ? 'd' + k : 'q') : 'w'); if (key === dreamKey) return; dreamKey = key;
  const body = $('dream-body'), bub = $('dreambubble'), wb = $('dream-whybox'), wl = $('dream-why'); wl.innerHTML = '';
  if (!asleep) { body.textContent = '牠醒著，等牠睡著再來看夢。'; bub.hidden = true; wb.hidden = true; return; }
  if (!dd) { body.textContent = '😴 睡得很安穩，這一段沒有夢（這個時辰沒有心事）。'; bub.hidden = true; wb.hidden = true; return; }
  body.innerHTML = ''; const ul = document.createElement('ul'); ul.className = 'dreamlist';
  dd.scenes.slice(0, k + 1).forEach((sc, j) => { const x = document.createElement('li'); x.textContent = sc.emoji + ' ' + sc.text; if (j === k) x.className = 'cur'; ul.appendChild(x); }); body.appendChild(ul);
  bub.hidden = false; bub.innerHTML = '<span class="live">●</span>' + dd.scenes[k].emoji + ' ' + dd.scenes[k].text;
  for (const w of dd.why) { const x = document.createElement('li'); x.textContent = w; wl.appendChild(x); } wb.hidden = false;
}
function sky() {
  const now = new Date(), sa = sunAltitude(now, TAICHUNG.lat, TAICHUNG.lng), ma = moonAltitude(now, TAICHUNG.lat, TAICHUNG.lng), mp = moonPhase(now), [em, nm] = phaseName(mp.phase);
  $('sun-alt').textContent = sg(sa); $('sun-bar').style.left = pc(sa); $('sun-note').textContent = sa > 0 ? '在地平線上' : '在地平線下';
  $('moon-alt').textContent = sg(ma); $('moon-bar').style.left = pc(ma); $('moon-note').textContent = (ma > 0 ? '在地平線上' : '在地平線下') + '　亮 ' + (mp.fraction * 100).toFixed(0) + '%'; $('moon-emoji').textContent = em; $('moon-name').textContent = nm; paint(sa); window.SKY = { sa, ma, sA: sunAzimuth(now, TAICHUNG.lat, TAICHUNG.lng), mA: moonAzimuth(now, TAICHUNG.lat, TAICHUNG.lng), frac: mp.fraction, phase: mp.phase }; win();
}
let cur = { b: '', asleep: false };
const CORNER = { 南邊: [22, 86], 北邊: [22, 18], 東邊: [86, 78], 西邊: [14, 78], 東南: [84, 88], 西南: [14, 88], 東北: [86, 16], 西北: [14, 16] };
const CR = CORNER[(window.PET && window.PET.corner)] || CORNER['南邊'];
const SPOT = { 吃: [88, 60], 窗邊: [50, 16], 張望: [50, 18], 找主人: [14, 50], 玩: [60, 46] };
let hold = null; // 餵食／陪玩時暫時把貓叫過去；其餘時間位置由逐幀函式決定
const place = (xy) => { hold = xy; };
$('bed').style.left = CR[0] + '%'; $('bed').style.top = (CR[1] + 2) + '%';
const fz = $('fuzz'); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, r = 25; fz.insertAdjacentHTML('beforeend', '<line x1="' + (r * Math.cos(a)).toFixed(1) + '" y1="' + (r * Math.sin(a)).toFixed(1) + '" x2="' + ((r + 5 + (i % 3) * 1.5) * Math.cos(a)).toFixed(1) + '" y2="' + ((r + 5 + (i % 3) * 1.5) * Math.sin(a)).toFixed(1) + '"/>'); }
function scene() { const c = $('cat'); c.classList.toggle('asleep', cur.asleep); c.classList.toggle('awake', !cur.asleep); hold = null;
  $('head').textContent = cur.asleep ? '💤' : cur.emoji || '🐾'; }
// 逐幀合成（24 幀）：每幀由「現在的時間」算出貓的位置與姿態（site/frame.js，純函式）；位置用指數平滑，點擊叫牠過去也不會瞬移
const HOURS = [...document.querySelectorAll('li[data-i]')].map((li) => ({ b: li.dataset.b, asleep: li.dataset.asleep === '1', dream: !!li.dataset.dream }));
const catEl = $('cat'); catEl.style.transition = 'none'; let px = CR[0], py = CR[1], last = 0;
function frame(ts) { requestAnimationFrame(frame); if (ts - last < 1000 / 24) return; last = ts;
  const f = frameAt(Date.now(), HOURS, window.PET && window.PET.corner), tx = hold ? hold[0] : f.x, ty = hold ? hold[1] : f.y, k = hold ? 0.06 : 0.12;
  px += (tx - px) * k; py += (ty - py) * k; catEl.style.left = px.toFixed(2) + '%'; catEl.style.top = py.toFixed(2) + '%';
  window.CATSTATE = { x: px, y: py, f };
  catEl.style.transform = 'translate(-50%,-50%) scale(' + f.scale + ') rotate(' + (f.tilt + f.twitch * 5) + 'deg)'; $('ceyes').style.opacity = f.eyesOpen ? 1 : 0.1; }
requestAnimationFrame(frame);
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
function paint(sa) { window.SKYALT = sa; const t = Math.max(0, Math.min(1, (sa + 8) / 20)); // 日出日落前後漸變
  const top = mix([34, 41, 77], [255, 238, 214], t), bot = mix([72, 70, 120], [255, 246, 233], t);
  document.body.style.setProperty('--sky1', 'rgb(' + top + ')'); document.body.style.setProperty('--sky2', 'rgb(' + bot + ')'); document.body.style.setProperty('--stars', (1 - t).toFixed(2));
  document.body.classList.toggle('night', t < 0.4); }
function win() { const w = window.WX, m = moonAltitude(new Date(), TAICHUNG.lat, TAICHUNG.lng), mp = moonPhase(new Date()), ul = $('win-why'); const why = [], parts = [];
  if (w) { why.push('台中現在 ' + w.t.toFixed(1) + '°C、' + w.x + '（天氣資料）');
    if (w.r) parts.push('窗外下雨了，雨滴一顆顆滑下玻璃'); else if (w.t < 17) parts.push('外面冷冷的，窗玻璃有點起霧'); else if (w.t > 29) parts.push('外面很熱，地板是涼的最舒服'); else if (w.c < 25) parts.push('天空很開，光一塊一塊落在地上'); else parts.push('外面灰灰的，雲很多'); }
  if (m > 5 && mp.fraction > 0.85) { parts.push('月亮又大又圓，掛在窗外'); why.push('月亮在地平線上 ' + m.toFixed(0) + '°，亮 ' + (mp.fraction * 100).toFixed(0) + '%'); }
  if (!parts.length) parts.push('窗外很安靜'); const seen = cur.asleep ? '。牠睡著了，什麼也沒看見。' : cur.b === '窗邊' || cur.b === '張望' ? '。牠正看著這一切，尾巴尖輕輕晃。' : '。';
  $('win-text').textContent = parts.join('，') + seen; ul.innerHTML = ''; for (const x of why.concat(['牠現在的狀態：' + (cur.asleep ? '睡著' : cur.b || '—')])) { const l = document.createElement('li'); l.textContent = x; ul.appendChild(l); } }
// 眼睛跟著指標、偶爾眨眼；點牠的臉就是摸摸
addEventListener('pointermove', (e) => { if (cur.asleep) return; const r = $('clock').getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1, k = Math.min(3, d / 60); for (const id of ['e1', 'e2']) $(id).style.transform = 'translate(' + (dx / d * k).toFixed(1) + 'px,' + (dy / d * k).toFixed(1) + 'px)'; });
setInterval(() => { if (cur.asleep) return; $('clock').classList.add('blink'); setTimeout(() => $('clock').classList.remove('blink'), 140); }, 3800);
const REACT = { 睡: '牠睡著，耳朵輕輕動了一下，沒有醒。', 找主人: '牠立刻靠過來，把頭頂進你的手心，咕嚕咕嚕。', 不安: '牠讓你摸了兩下，又盯向別處。', 玩: '牠抓住你的手指，又咬又踢，當成玩具。', 吃: '牠頭也不抬，一邊吃一邊讓你摸。', 舔毛: '牠停下舔毛，看你一眼，繼續舔。', 巡視: '牠繞著你的腳邊走了一圈，尾巴掃過去。', 窗邊: '牠偏過頭，蹭了蹭你的手，又望回窗外。', 張望: '牠耳朵轉向你，沒動，但讓你摸。' };
let pets = 0, session = 0; try { pets = +localStorage.getItem('pets') || 0; } catch (e) {}
const petIt = (x, y) => { session++; pets++; try { localStorage.setItem('pets', pets); } catch (e) {} for (const c of [$('clock'), $('cat')]) { c.classList.remove('pet'); void c.getBoundingClientRect(); c.classList.add('pet'); }
  const h = document.createElement('div'); h.className = 'heart'; h.textContent = cur.asleep ? '💤' : '💗'; h.style.left = x + 'px'; h.style.top = y + 'px'; document.body.appendChild(h); setTimeout(() => h.remove(), 1200);
  const line = session % 8 === 0 && !cur.asleep ? '摸太久了，牠輕輕咬了你一下，意思是：夠了。' : REACT[cur.asleep ? '睡' : cur.b] || '牠瞇起眼睛，咕嚕了一聲。';
  $('now-text').textContent = '🐾 ' + line; $('pets').textContent = '今天摸了 ' + session + ' 下（累計 ' + pets + '）'; };
$('clock').addEventListener('click', (e) => petIt(e.clientX - 10, e.clientY - 20)); $('cat').addEventListener('click', (e) => petIt(e.clientX - 10, e.clientY - 40)); $('clock').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { const r = $('clock').getBoundingClientRect(); petIt(r.left + r.width / 2, r.top + 40); } });
document.querySelectorAll('#strip button').forEach((b) => b.addEventListener('click', () => { const li = document.querySelector('li[data-i="' + b.dataset.i + '"]'); $('now-text').textContent = li.dataset.emoji + ' ' + li.dataset.text; $('tag').textContent = li.dataset.when + '　' + li.dataset.range + ' 點（你點的時段）'; }));
// 餵食與陪玩：反應依引擎的心情與食慾（句子是助理暫定樣板），次數只存在這個瀏覽器、按日歸零
const PET = window.PET || {}, CAP = [1, 2, 3][PET.appetite] ?? 2; // 食慾高一天吃得多（換算為助理暫定）
const K = 'care:' + window.DAYKEY; let care = { fed: 0, played: 0 }; try { care = JSON.parse(localStorage.getItem(K)) || care; } catch (e) {}
const save = () => { try { localStorage.setItem(K, JSON.stringify(care)); } catch (e) {} };
const note = (el, t) => { let n = el.querySelector('.n'); if (!n) { n = document.createElement('i'); n.className = 'n'; el.appendChild(n); } n.textContent = t; };
const refreshNotes = () => { note($('bowl'), care.fed + '/' + CAP); note($('toy'), '×' + care.played); }; refreshNotes();
const say = (line, why) => { $('now-text').textContent = '🐾 ' + line; $('why').innerHTML = ''; for (const w of why) { const x = document.createElement('li'); x.textContent = w; $('why').appendChild(x); } };
const back = () => setTimeout(() => { hold = null; scene(); }, 6000);
function feed() { const why = ['食慾 ' + PET.appetite + '（0–2，引擎每日欄位）→ 今天最多吃 ' + CAP + ' 次（助理暫定換算）'];
  if (cur.asleep) { say('牠睡著了，食盆先放著，醒了再吃。', why.concat('牠現在睡著（今天這個時辰的行為）')); return; }
  if (care.fed >= CAP) { say('牠聞了聞食盆，轉頭走開：今天吃夠了。', why); return; }
  place(SPOT.吃); $('head').textContent = '🍽️'; care.fed++; save(); refreshNotes(); setTimeout(() => { say('牠低頭吃了一陣，滿足地舔舔嘴。', why); }, 2600); back(); }
function play() { const m = PET.mood, why = ['心情「' + m + '」（引擎每日欄位）決定牠理不理毛線球'];
  if (cur.asleep) { say('牠睡著了，毛線球滾到牠旁邊也沒醒。', why.concat('牠現在睡著')); return; }
  const R = { 好動: ['牠撲上去又抓又滾，玩得很起勁。', 1], 煩躁: ['牠撥了一下毛線球，甩著尾巴走開了。', 0], 退縮: ['牠看了一眼毛線球，別過頭去。', 0], 警覺: ['牠盯著毛線球，耳朵轉來轉去，不敢靠近。', 0] }[m] || ['牠湊過去聞了聞。', 0];
  if (R[1]) { place(SPOT.玩); $('head').textContent = '🧶'; care.played++; save(); refreshNotes(); setTimeout(() => say(R[0], why), 2600); back(); } else say(R[0], why); }
for (const [id, fn] of [['bowl', feed], ['toy', play]]) { $(id).addEventListener('click', fn); $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') fn(); }); }
tick(); setInterval(tick, 1000); sky(); setInterval(sky, 60000);
if (!location.search.includes('2d')) import('./room3d.js').then((m) => m.startRoom3D($('room'), { corner: window.PET && window.PET.corner, api: { feed, play, pet: petIt } })).catch(() => {});
</script></body></html>
`;
}
const SHICHEN_LABEL = SHICHEN.map((c, i) => `${RANGE[i]}點`);
