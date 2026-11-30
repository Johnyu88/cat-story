// 3D 房間（three.js）：只負責「畫」。貓每一幀的位置與姿態由 frameAt 決定（render.js 平滑後放進 window.CATSTATE），
// 這裡不決定貓做什麼、也不用亂數。載入失敗（沒有 WebGL 等）就回傳 false，頁面維持 2D 房間。
// 配色與花紋：虎斑；眼睛偏深。
const W = 6, D = 4.4; // 房間寬、深（世界單位）；百分比座標 → 世界座標：x:(p-50)/100*W、z:(p-50)/100*D
const wx = (x) => ((x - 50) / 100) * W, wz = (y) => ((y - 50) / 100) * D;
const SPOT = { 吃: [88, 60], 玩: [60, 46] }, CORNER = { 南邊: [22, 86], 北邊: [22, 18], 東邊: [86, 78], 西邊: [14, 78], 東南: [84, 88], 西南: [14, 88], 東北: [86, 16], 西北: [14, 16] };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export async function startRoom3D(room, { three = './three.module.js', corner = '南邊', api = {} } = {}) {
  let T; try { T = await import(three); } catch (e) { return false; }
  const canvas = room.querySelector('#room3d'); if (!canvas) return false;
  let r; try { r = new T.WebGLRenderer({ canvas, antialias: true }); } catch (e) { return false; }
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 0.1, 60);
  const std = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, ...o });
  const add = (parent, geo, mat, [x, y, z] = [0, 0, 0], shadow = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };

  // 燈：太陽與月亮各一盞方向光（會投影），加環境光。光從窗進來：窗在北牆（助理暫定的簡化：
  // 取真實的高度與東西向位置，南北向一律從窗這側來），窗框的十字會在地板上投出影子。
  const sun = new T.DirectionalLight(0xfff1d6, 0), moon = new T.DirectionalLight(0xaecbff, 0);
  for (const L of [sun, moon]) { L.castShadow = true; L.shadow.mapSize.set(1024, 1024); Object.assign(L.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 24 }); L.shadow.bias = -0.0008; L.shadow.radius = 3; scene.add(L, L.target); }
  const amb = new T.HemisphereLight(0xffffff, 0xd9c3a0, 0.7); scene.add(amb);

  // 地板（格子）、牆（開窗洞）、窗框、窗外天空（太陽與月亮的圓盤）
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#f3dcb8'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f8e8cc'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  const tex = new T.CanvasTexture(cv); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(W / 1.2, D / 1.2); tex.colorSpace = T.SRGBColorSpace;
  const floor = add(scene, new T.PlaneGeometry(W, D), new T.MeshStandardMaterial({ map: tex, roughness: 0.9 }), [0, 0, 0], false); floor.rotation.x = -Math.PI / 2;
  const WZ = -D / 2 - 0.05, WX0 = -0.75, WX1 = 0.75, WY0 = 0.85, WY1 = 1.85, wallM = std(0xf4e6cf); // 窗洞 x∈[-0.75,0.75]、y∈[0.85,1.85]
  add(scene, new T.BoxGeometry(W / 2 + WX0, 2.4, 0.1), wallM, [(-W / 2 + WX0) / 2, 1.2, WZ]); add(scene, new T.BoxGeometry(W / 2 - WX1, 2.4, 0.1), wallM, [(W / 2 + WX1) / 2, 1.2, WZ]);
  add(scene, new T.BoxGeometry(WX1 - WX0, WY0, 0.1), wallM, [0, WY0 / 2, WZ]); add(scene, new T.BoxGeometry(WX1 - WX0, 2.4 - WY1, 0.1), wallM, [0, (WY1 + 2.4) / 2, WZ]);
  for (const [w, h, x, y] of [[1.62, 0.06, 0, WY1 + 0.03], [1.62, 0.06, 0, WY0 - 0.03], [0.06, 1.0, WX0 - 0.03, 1.35], [0.06, 1.0, WX1 + 0.03, 1.35], [0.04, 1.0, 0, 1.35], [1.5, 0.04, 0, 1.35]]) add(scene, new T.BoxGeometry(w, h, 0.08), std(0x8a5e36), [x, y, WZ]);
  const pane = add(scene, new T.PlaneGeometry(6, 4), new T.MeshBasicMaterial({ color: 0x9ad0ff }), [0, 1.6, -D / 2 - 0.5], false); // 窗外天空
  const disc = (color, r) => add(scene, new T.CircleGeometry(r, 28), new T.MeshBasicMaterial({ color }), [0, 0, -D / 2 - 0.45], false);
  const sunDisc = disc(0xfff0a8, 0.13), moonDisc = disc(0xf4f1e4, 0.11), moonShade = disc(0x222a4d, 0.11); moonShade.position.z = -D / 2 - 0.44;

  // 家具：窩、食盆、毛線球
  const bx = wx((CORNER[corner] || CORNER.南邊)[0]), bz = wz((CORNER[corner] || CORNER.南邊)[1]);
  const bed = new T.Group(); bed.position.set(bx, 0, bz); scene.add(bed);
  add(bed, new T.TorusGeometry(0.5, 0.17, 12, 28), std(0xc9955e), [0, 0.15, 0]).rotation.x = Math.PI / 2; add(bed, new T.CylinderGeometry(0.5, 0.5, 0.1, 28), std(0xe8c9a0), [0, 0.06, 0]);
  const bowl = new T.Group(); bowl.position.set(wx(SPOT.吃[0]), 0, wz(SPOT.吃[1])); bowl.userData.kind = 'bowl'; scene.add(bowl);
  add(bowl, new T.CylinderGeometry(0.3, 0.2, 0.16, 20), std(0x7fb7a4), [0, 0.08, 0]); add(bowl, new T.CylinderGeometry(0.24, 0.24, 0.02, 20), std(0xb5732e), [0, 0.15, 0]);
  const yarn = new T.Group(); yarn.position.set(wx(SPOT.玩[0]), 0, wz(SPOT.玩[1])); yarn.userData.kind = 'toy'; scene.add(yarn);
  const ball = add(yarn, new T.SphereGeometry(0.2, 20, 14), std(0xef7f95), [0, 0.2, 0]); add(yarn, new T.TorusGeometry(0.2, 0.012, 6, 24), std(0xc95b73), [0, 0.2, 0]).rotation.x = 0.9;

  // 貓：虎斑、低多邊形（z 軸朝前）
  const FUR = 0xb88555, STRIPE = 0x5a3b22, cat = new T.Group(), body = new T.Group(); cat.userData.kind = 'cat'; cat.add(body); scene.add(cat);
  const bodyM = add(body, new T.SphereGeometry(0.38, 20, 16), std(FUR), [0, 0.42, 0]); bodyM.scale.set(0.95, 0.85, 1.45);
  for (const z of [-0.28, 0, 0.28]) { const s = add(body, new T.TorusGeometry(0.34 - Math.abs(z) * 0.2, 0.025, 6, 20), std(STRIPE), [0, 0.43, z * 1.1], false); s.scale.set(0.95, 0.85, 1); }
  const head = new T.Group(); head.position.set(0, 0.62, 0.62); body.add(head);
  add(head, new T.SphereGeometry(0.27, 20, 16), std(FUR)); for (const sx of [-1, 1]) add(head, new T.ConeGeometry(0.09, 0.2, 4), std(FUR), [sx * 0.15, 0.27, -0.02]);
  for (const x of [-0.07, 0, 0.07]) add(head, new T.BoxGeometry(0.025, 0.1, 0.02), std(STRIPE), [x, 0.2, 0.2], false);
  const eyes = new T.Group(); head.add(eyes); for (const sx of [-1, 1]) add(eyes, new T.SphereGeometry(0.045, 10, 8), new T.MeshBasicMaterial({ color: 0x3a2a1c }), [sx * 0.105, 0.04, 0.235], false);
  add(head, new T.SphereGeometry(0.03, 8, 6), new T.MeshBasicMaterial({ color: 0xffb8c6 }), [0, -0.03, 0.26], false);
  const legs = []; for (const [x, z] of [[-0.2, 0.34], [0.2, 0.34], [-0.2, -0.34], [0.2, -0.34]]) { const l = new T.Group(); l.position.set(x, 0.24, z); body.add(l); add(l, new T.CylinderGeometry(0.06, 0.055, 0.3, 8), std(FUR), [0, -0.1, 0]); legs.push(l); }
  const tail = [], tailRoot = new T.Group(); tailRoot.position.set(0, 0.5, -0.5); body.add(tailRoot);
  let parent = tailRoot; for (let i = 0; i < 6; i++) { const seg = new T.Group(); seg.position.set(0, 0.06, -0.1); parent.add(seg); add(seg, new T.SphereGeometry(0.06 - i * 0.003, 8, 6), std(i % 2 ? STRIPE : FUR)); tail.push(seg); parent = seg; }
  const shadowDisc = add(scene, new T.CircleGeometry(0.55, 24), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16 }), [0, 0.005, 0], false); shadowDisc.rotation.x = -Math.PI / 2;

  const fit = () => { const w = room.clientWidth, h = room.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < 1.3 ? 46 : 34; cam.position.set(0, 5.0, 4.5); cam.lookAt(0, 0.3, -0.25); cam.updateProjectionMatrix(); };
  fit(); addEventListener('resize', fit); room.classList.add('r3d');

  // 點擊：貓／食盆／毛線球
  const ray = new T.Raycaster(), ptr = new T.Vector2();
  canvas.addEventListener('click', (e) => { const b = canvas.getBoundingClientRect(); ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(ptr, cam);
    const hit = ray.intersectObjects([cat, bowl, yarn], true)[0]; if (!hit) return; let o = hit.object; while (o && !o.userData.kind) o = o.parent;
    if (o.userData.kind === 'bowl') api.feed && api.feed(); else if (o.userData.kind === 'toy') api.play && api.play(); else if (o.userData.kind === 'cat') api.pet && api.pet(e.clientX - 10, e.clientY - 40); });

  let heading = 0, lx = null, lz = null, phase = 0, lastT = 0, speedS = 0;
  const loop = (ts) => { requestAnimationFrame(loop); if (ts - lastT < 1000 / 24) return; const dt = Math.min((ts - lastT) / 1000, 0.1); lastT = ts;
    const S = window.CATSTATE; if (!S) return; const f = S.f, x = wx(S.x), z = wz(S.y);
    // 天色與光：太陽、月亮的高度與東西向位置（window.SKY，render.js 每分鐘算）
    const K = window.SKY || { sa: 30, ma: -20, sA: 180, mA: 0, frac: 0.5, phase: 0.25 }, rd = Math.PI / 180, sa = K.sa, t = Math.max(0, Math.min(1, (sa + 8) / 20));
    const place = (L, alt, az, I, col) => { const h = Math.max(alt, 4) * rd, ew = Math.sin(az * rd) * Math.cos(h), ns = Math.max(0.25, Math.abs(Math.cos(az * rd)) * Math.cos(h)); L.position.set(ew * 10, Math.sin(h) * 10, -ns * 10); L.target.position.set(0, 0, 0); L.intensity = I; L.color.setRGB(...col); };
    const warm = Math.max(0, Math.min(1, sa / 25)), sunI = sa > 0 ? 1.7 * Math.min(1, sa / 12) : 0;
    place(sun, sa, K.sA, sunI, [1, 0.62 + 0.33 * warm, 0.4 + 0.5 * warm]);
    const moonI = K.ma > 0 ? 0.75 * K.frac * Math.min(1, K.ma / 12) * (1 - t) : 0; place(moon, K.ma, K.mA, moonI, [0.68, 0.8, 1]);
    amb.intensity = 0.3 + 0.85 * t; amb.color.setRGB(0.75 + 0.25 * t, 0.8 + 0.2 * t, 1); const c = mix([22, 28, 62], [154, 208, 255], t); pane.material.color.setRGB(c[0] / 255, c[1] / 255, c[2] / 255);
    scene.background = new T.Color(...mix([22, 28, 62], [255, 238, 214], t).map((v) => v / 255));
    // 窗外的太陽與月亮：高度對應上下、東西向對應左右（月缺用一片暗圓遮住一側）
    const skyXY = (alt, az) => [Math.max(-0.6, Math.min(0.6, Math.sin(az * rd) * 0.9)), 0.95 + Math.max(0, Math.min(1, alt / 70)) * 0.8];
    sunDisc.visible = sa > -2; if (sunDisc.visible) { const [x, y] = skyXY(sa, K.sA); sunDisc.position.set(x, y, sunDisc.position.z); sunDisc.material.color.setRGB(1, 0.78 + 0.2 * warm, 0.45 + 0.4 * warm); }
    moonDisc.visible = moonShade.visible = K.ma > -2; if (moonDisc.visible) { const [x, y] = skyXY(K.ma, K.mA), off = (1 - K.frac) * 0.22 * (K.phase < 0.5 ? 1 : -1); moonDisc.position.set(x, y, moonDisc.position.z); moonShade.position.set(x + off, y, moonShade.position.z); moonShade.material.color.setRGB(c[0] / 255 * 0.95, c[1] / 255 * 0.95, c[2] / 255 * 0.95); moonShade.visible = K.frac < 0.97; }
    // 位置、朝向（動的時候朝移動方向）、步伐
    const dx = lx == null ? 0 : x - lx, dz = lz == null ? 0 : z - lz; lx = x; lz = z; const sp = Math.hypot(dx, dz) / Math.max(dt, 1e-3); speedS += (sp - speedS) * 0.2;
    if (sp > 0.05) { const want = Math.atan2(dx, dz); let d = want - heading; d = Math.atan2(Math.sin(d), Math.cos(d)); heading += d * Math.min(1, dt * 6); }
    cat.position.set(x, 0, z); cat.rotation.y = heading; shadowDisc.position.set(x, 0.005, z);
    const walking = !f.asleep && speedS > 0.08; phase += dt * (walking ? 7 + speedS * 4 : 0);
    legs.forEach((l, i) => { l.rotation.x = walking ? Math.sin(phase + (i % 2 ? 0 : Math.PI)) * 0.5 : 0; });
    if (f.twitch) { legs[0].rotation.x = f.twitch * 0.7; legs[3].rotation.x = -f.twitch * 0.5; head.rotation.z = Math.sin(ts / 35) * 0.07 * f.twitch; } else head.rotation.z *= 0.8;
    body.position.y = walking ? Math.abs(Math.sin(phase)) * 0.025 : 0;
    // 睡著：身體壓低、頭放低、眼睛閉；醒著：呼吸、尾巴擺、眨眼
    const tgtY = f.asleep ? 0.72 : 1; body.scale.y += (tgtY * f.scale - body.scale.y) * 0.15; body.scale.x = body.scale.z = f.scale;
    head.position.y += ((f.asleep ? 0.46 : 0.62) - head.position.y) * 0.15; head.rotation.x += ((f.asleep ? 0.5 : 0) - head.rotation.x) * 0.15;
    eyes.scale.y += ((f.eyesOpen ? 1 : 0.08) - eyes.scale.y) * 0.5;
    tail.forEach((s, i) => { s.rotation.x = f.asleep ? -0.25 : -0.12; s.rotation.y = f.asleep ? 0.18 : Math.sin(ts / 600 - i * 0.55) * (0.12 + i * 0.03) * (1 + f.tilt * 0.1); });
    ball.rotation.y += dt * 0.5; r.render(scene, cam); };
  requestAnimationFrame(loop); return true;
}
