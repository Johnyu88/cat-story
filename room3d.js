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

  // 燈：太陽（方向光）＋環境光，隨太陽高度變
  const sun = new T.DirectionalLight(0xfff1d6, 1.2); sun.position.set(-3, 6, 2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 4, bottom: -4 }); scene.add(sun); const amb = new T.HemisphereLight(0xffffff, 0xd9c3a0, 0.7); scene.add(amb);

  // 地板（格子）、牆、窗
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#f3dcb8'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f8e8cc'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  const tex = new T.CanvasTexture(cv); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(W / 1.2, D / 1.2); tex.colorSpace = T.SRGBColorSpace;
  const floor = add(scene, new T.PlaneGeometry(W, D), new T.MeshStandardMaterial({ map: tex, roughness: 0.9 }), [0, 0, 0], false); floor.rotation.x = -Math.PI / 2;
  const wall = add(scene, new T.BoxGeometry(W, 2.4, 0.1), std(0xf4e6cf), [0, 1.2, -D / 2 - 0.05], false);
  const pane = add(scene, new T.PlaneGeometry(1.5, 1.0), new T.MeshBasicMaterial({ color: 0x9ad0ff }), [0, 1.35, -D / 2 + 0.01], false);
  for (const [w, h, x, y] of [[1.62, 0.06, 0, 1.88], [1.62, 0.06, 0, 0.82], [0.06, 1.0, -0.78, 1.35], [0.06, 1.0, 0.78, 1.35], [0.04, 1.0, 0, 1.35]]) add(scene, new T.BoxGeometry(w, h, 0.08), std(0x8a5e36), [x, y, -D / 2 + 0.03], false);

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

  const fit = () => { const w = room.clientWidth, h = room.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < 1.3 ? 46 : 34; cam.position.set(0, 5.4, 4.6); cam.lookAt(0, 0.2, 0.2); cam.updateProjectionMatrix(); };
  fit(); addEventListener('resize', fit); room.classList.add('r3d');

  // 點擊：貓／食盆／毛線球
  const ray = new T.Raycaster(), ptr = new T.Vector2();
  canvas.addEventListener('click', (e) => { const b = canvas.getBoundingClientRect(); ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(ptr, cam);
    const hit = ray.intersectObjects([cat, bowl, yarn], true)[0]; if (!hit) return; let o = hit.object; while (o && !o.userData.kind) o = o.parent;
    if (o.userData.kind === 'bowl') api.feed && api.feed(); else if (o.userData.kind === 'toy') api.play && api.play(); else if (o.userData.kind === 'cat') api.pet && api.pet(e.clientX - 10, e.clientY - 40); });

  let heading = 0, lx = null, lz = null, phase = 0, lastT = 0, speedS = 0;
  const loop = (ts) => { requestAnimationFrame(loop); if (ts - lastT < 1000 / 24) return; const dt = Math.min((ts - lastT) / 1000, 0.1); lastT = ts;
    const S = window.CATSTATE; if (!S) return; const f = S.f, x = wx(S.x), z = wz(S.y);
    // 天色：太陽高度 → 燈光與窗外
    const sa = typeof window.SKYALT === 'number' ? window.SKYALT : 30, t = Math.max(0, Math.min(1, (sa + 8) / 20));
    sun.intensity = 0.1 + 1.2 * t; amb.intensity = 0.35 + 0.45 * t; const c = mix([34, 41, 77], [154, 208, 255], t); pane.material.color.setRGB(c[0] / 255, c[1] / 255, c[2] / 255); scene.background = new T.Color(...mix([34, 41, 77], [255, 238, 214], t).map((v) => v / 255));
    sun.position.set(-3 + 6 * (1 - t) * 0.3, 2 + 5 * t, 2);
    // 位置、朝向（動的時候朝移動方向）、步伐
    const dx = lx == null ? 0 : x - lx, dz = lz == null ? 0 : z - lz; lx = x; lz = z; const sp = Math.hypot(dx, dz) / Math.max(dt, 1e-3); speedS += (sp - speedS) * 0.2;
    if (sp > 0.05) { const want = Math.atan2(dx, dz); let d = want - heading; d = Math.atan2(Math.sin(d), Math.cos(d)); heading += d * Math.min(1, dt * 6); }
    cat.position.set(x, 0, z); cat.rotation.y = heading; shadowDisc.position.set(x, 0.005, z);
    const walking = !f.asleep && speedS > 0.08; phase += dt * (walking ? 7 + speedS * 4 : 0);
    legs.forEach((l, i) => { l.rotation.x = walking ? Math.sin(phase + (i % 2 ? 0 : Math.PI)) * 0.5 : 0; });
    body.position.y = walking ? Math.abs(Math.sin(phase)) * 0.025 : 0;
    // 睡著：身體壓低、頭放低、眼睛閉；醒著：呼吸、尾巴擺、眨眼
    const tgtY = f.asleep ? 0.72 : 1; body.scale.y += (tgtY * f.scale - body.scale.y) * 0.15; body.scale.x = body.scale.z = f.scale;
    head.position.y += ((f.asleep ? 0.46 : 0.62) - head.position.y) * 0.15; head.rotation.x += ((f.asleep ? 0.5 : 0) - head.rotation.x) * 0.15;
    eyes.scale.y += ((f.eyesOpen ? 1 : 0.08) - eyes.scale.y) * 0.5;
    tail.forEach((s, i) => { s.rotation.x = f.asleep ? -0.25 : -0.12; s.rotation.y = f.asleep ? 0.18 : Math.sin(ts / 600 - i * 0.55) * (0.12 + i * 0.03) * (1 + f.tilt * 0.1); });
    ball.rotation.y += dt * 0.5; r.render(scene, cam); };
  requestAnimationFrame(loop); return true;
}
