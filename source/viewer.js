// 3D viewer on the Home page. Model units are millimetres; the cartridge is stored fully seated in the reader.
import * as THREE from 'three';
import { OrbitControls } from 'orbit';
import { GLTFLoader } from 'gltf';
import { RoomEnvironment } from 'room';

const stage = document.getElementById('stage'), partBox = document.getElementById('part');
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
// prefix of the part name -> [title, what it does]
const INFO = [
  ['cart_01b', 'Optical detection window', 'Transparent region under the chambers for imaging and optical readings.'], ['cart_09b', 'Optical detection window', 'Transparent region under the chambers for imaging and optical readings.'],
  ['cart_01', 'Culture-chamber floor', 'Optical glass or COC. Clear base for imaging and detection.'], ['cart_02b', 'Activated electrodes', 'The electrode ahead of a droplet is switched on to pull it forward.'],
  ['cart_02', 'Electrode array', 'Patterned ITO. Each electrode is addressed on its own to move droplets.'], ['cart_03', 'Electrical contact pads', 'Gold pads that meet the pogo pins in the reader.'],
  ['cart_04', 'Optional sensor elements', 'Gold or platinum, for example for impedance in later versions.'], ['cart_05', 'Dielectric layer', 'Parylene-C. Insulates the electrodes.'],
  ['cart_06', 'Hydrophobic coating', 'Teflon AF or Cytop. Lets droplets move under EWOD.'], ['cart_07', 'Structural layer', 'COC, or PDMS for early prototypes. Forms the droplet region and chambers.'],
  ['cart_08', 'Sealing layer', 'Medical-grade adhesive or thermal bond. Prevents leaks.'], ['cart_09', 'Top layer', 'COC or COP enclosure with the loading ports.'],
  ['cart_10', 'Counter-electrode', 'Transparent upper electrode of the closed two-plate design.'], ['cart_11', 'Loading ports', 'The large one is the sample inlet. The other two are for reagents and drugs.'],
  ['cart_12', 'QR code', 'Identifies the cartridge and loads its experiment settings. Placeholder pattern.'], ['cart_13', 'ECM hydrogel', 'Matrigel or another hydrogel that supports the organoids.'],
  ['cart_14', 'Tumor organoids', 'Stay in their chamber for the whole experiment.'], ['cart_15', 'Droplets', 'Medium, drug or reagent moved across the electrodes.'], ['cart_16', 'Waste chamber', 'Collects used droplets away from the sample.'],
  ['reader_01', 'Bottom housing', 'Holds the circuit board and optics.'], ['reader_02', 'Feet', ''], ['reader_03', 'Main circuit board', 'Carries the control and measurement electronics.'],
  ['reader_04a', 'DMF electrode driver', 'Generates the electrode activation signals.'], ['reader_04b', 'Microcontroller', 'Controls the LEDs, cartridge operations and sensors.'], ['reader_04c', 'Embedded processor and memory', 'Manages acquisition and temporarily stores data.'],
  ['reader_04d', 'Photodiode amplifier and ADC', 'Amplifies weak optical signals and makes them digital.'], ['reader_04e', 'LED drivers', 'Control the illumination.'], ['reader_04f', 'Power management', 'Regulates internal power.'], ['reader_04', 'Board components', ''],
  ['reader_05', 'USB-C port', 'Sends images, readings and metadata to the PC.'], ['reader_06', 'Optical baseplate', 'Keeps the optics aligned under the cartridge.'], ['reader_07a', 'Emission filter', 'Blocks leftover excitation light.'],
  ['reader_07b', 'CMOS camera', 'Takes bright-field and fluorescence images.'], ['reader_07c', 'CMOS camera', 'Takes bright-field and fluorescence images.'], ['reader_07d', 'Filter cube', 'Holds the dichroic mirror and filters.'], ['reader_07e', 'Dichroic mirror', 'Separates excitation light from emitted light.'],
  ['reader_07f', 'Excitation filter', 'Selects the excitation wavelength.'], ['reader_07g', 'Excitation LED', 'Excites the fluorescent probe.'], ['reader_07h', 'Excitation LED', 'Excites the fluorescent probe.'], ['reader_07', 'Objective lens', 'Collects light from the chamber.'],
  ['reader_08', 'Silicon photodiode', 'Measures transmitted and fluorescent light.'], ['reader_09', 'Focusing mechanism', 'Moves the optics into focus.'], ['reader_10', 'Cartridge tray', 'Guide rails, stop and alignment pins.'],
  ['reader_11', 'Pogo-pin block', 'Connects the reader to the cartridge pads.'], ['reader_12', 'Pogo pins', 'Spring-loaded contacts.'], ['reader_13', 'Upper optics plate', 'Carries the parts that sit above the cartridge.'],
  ['reader_14', 'Bright-field LED', 'Transmitted light for microscopy.'], ['reader_15', 'Absorbance LED and filter', 'Light for absorbance readings.'], ['reader_16', 'Luminescence detector', 'Light-shielded, for very weak signals. Needs no excitation LED.'],
  ['reader_17', 'Top housing', ''], ['reader_18', 'OncoScan reader', ''], ['reader_19', 'Cartridge slot', 'The cartridge slides in here.'], ['reader_20', 'Cartridge lock', 'Slide to lock the cartridge in place.'], ['reader_21', 'Cartridge lock', 'Slide to lock the cartridge in place.'], ['reader_22', 'Cartridge lock', 'Slide to lock the cartridge in place.'],
  ['reader_23', 'USB-C port', 'Sends images, readings and metadata to the PC.'], ['reader_24', 'Lid hinge', ''], ['reader_25', 'Lid hinge', ''], ['reader_26', 'Detection lid', 'Closes light-tight over the optical area.']];
const nm = n => n.name;
const info = n => INFO.find(i => n.startsWith(i[0]));

const RO = { bottom: 0, pcb: 30, optics: 68, tray: 112, latch: 112, pogo: 126, lidopt: 158, top: 202, lid: 202 };
const CO = { floor: 0, elec: 15, diel: 29, hyd: 41.5, ecm: 56, struct: 70, seal: 84, top: 97 };
// alpha and colour of the clear cartridge layers when they are pulled apart: [flat faces, side walls, colour]
const TINT = { Seal_film: [.65, .95, '#EADDB2'], Parylene: [.62, .95, '#B2C2E8'], Hydrophobic: [.6, .95, '#F4C9A0'], Struct_COC: [.65, .9, '#D3E0E9'], Top_COC: [.35, .85, '#CFE8F3'], ITO_counter: [.55, .6, '#A9DDD0'], Base_glass: [.95, 1, '#CFE6F0'] };
// target, azimuth and elevation in degrees, width and height the view has to fit (mm)
const VIEWS = {
  assembled: { t: [74, 22, -22], az: 40, el: 30, w: 186, h: 130, out: 40 }, lid: { t: [78, 42, -34], az: 26, el: 34, w: 186, h: 165, out: 0, lid: 105, lock: 1 },
  inside: { t: [75, 128, -39], az: 42, el: 20, w: 180, h: 315, out: 0, ex: 1 }, cartridge: { t: [66.6, 79, -33], az: -42, el: 24, w: 100, h: 140, out: 0, cart: 1 } };

function fallback(msg) {
  stage.querySelectorAll('canvas,.zoom,.ctl,.hint').forEach(e => e.remove());
  const i = new Image(); i.className = 'fb'; i.src = window.IMG.fallback; i.alt = 'OncoScan reader with the cartridge half inserted'; stage.append(i); console.warn(msg);
}
try { await start(); } catch (e) { fallback(e); }

async function start() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.NoToneMapping; stage.prepend(renderer.domElement);
  renderer.domElement.setAttribute('role', 'img'); renderer.domElement.setAttribute('aria-label', 'Interactive 3D model of the OncoScan reader and cartridge. Use the buttons below to change the view.');
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 5, 4000), pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .5;
  const key = new THREE.DirectionalLight('#fff', 1.25); key.position.set(-70, 330, 190); key.target.position.set(75, 20, -30); key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -190, right: 190, top: 190, bottom: -190, near: 50, far: 700 }); key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 14; key.shadow.blurSamples = 25; key.shadow.bias = -.0006; key.shadow.normalBias = .4; scene.add(key, key.target);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.ShadowMaterial({ opacity: .2, color: '#33485c' })); ground.rotation.x = -Math.PI / 2; ground.position.y = -2.6; ground.receiveShadow = true; scene.add(ground);

  const b64 = document.getElementById('glb').textContent.trim(), buf = Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer;
  const gltf = await new GLTFLoader().parseAsync(buf, '');
  const parts = [], meshes = [];
  const reader = new THREE.Group(), cart = new THREE.Group(); scene.add(reader, cart);
  for (const node of [...gltf.scene.children]) {
    const isC = node.name.startsWith('cart_'), g = String(node.userData.grp).replace(/^(Cartridge|Parts)_/, '');
    const p = { name: node.name, node, isC, g, info: info(node.name), mats: [] }; (isC ? cart : reader).add(node); parts.push(p);
    const ghost = /reader_(17|26)/.test(node.name);
    node.traverse(m => {
      if (!m.isMesh) return;
      m.material = m.material.clone(); const mt = m.material, key_ = mt.name.replace('w_', ''), base = key_.replace('__side', ''), side = key_.endsWith('__side');
      const clear = mt.opacity < 1; mt.side = THREE.FrontSide; mt.depthWrite = !clear; mt.transparent = clear; m.castShadow = isC ? nm(node).startsWith('cart_01_') : !clear; m.receiveShadow = !clear && !isC; m.userData.part = p;
      const tn = TINT[base]; p.mats.push({ mt, m, o0: mt.opacity, c0: mt.color.clone(), o1: tn ? tn[side ? 1 : 0] : mt.opacity, c1: tn ? new THREE.Color(tn[2]) : mt.color.clone(), ghost });
      if (clear) m.renderOrder = 2 + (CO[g] || 0) / 100;
      meshes.push(m);
      if (/reader_(01|17|26|10)|cart_0[79]_/.test(node.name)) {
        const l = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 32), new THREE.LineBasicMaterial({ color: isC ? '#7FA9BC' : '#8C9AA6', transparent: true, opacity: isC ? .55 : .42 })); l.raycast = () => {}; l.renderOrder = 4; m.add(l);
      }
    });
  }
  const S = { out: still ? 40 : 78, lid: 0, lock: 0, ex: 0, cx: 0 }, hinge = new THREE.Vector3(60, 50.7, 0); let shade = .22;
  function pose() {
    for (const p of parts) {
      const n = p.node; n.position.set(0, 0, 0); n.rotation.set(0, 0, 0);
      if (p.isC) n.position.set(0, CO[p.g] * S.cx + RO.tray * S.ex, S.out);
      else {
        n.position.y = RO[p.g] * S.ex; if (p.g === 'latch') n.position.x = -8.2 * S.lock;
        if (p.g === 'lid' && S.lid) { const a = S.lid * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); n.rotation.z = a; n.position.x += hinge.x - (c * hinge.x - s * hinge.y); n.position.y += hinge.y - (s * hinge.x + c * hinge.y); }
      }
      for (const q of p.mats) {
        const o = q.ghost ? 1 - .84 * S.ex : q.o0 + (q.o1 - q.o0) * S.cx; q.mt.opacity = o; q.mt.color.copy(q.c0).lerp(q.c1, S.cx);
        if (q.ghost) { const t = o < .995; if (q.mt.transparent !== t) { q.mt.transparent = t; q.mt.depthWrite = !t; q.mt.needsUpdate = true; q.m.castShadow = !t; q.m.renderOrder = t ? 3 : 0; } }
      }
    }
    ground.material.opacity = shade * (1 - S.cx) * (1 - .6 * S.ex);
  }
  const ctl = new OrbitControls(cam, renderer.domElement); ctl.enableDamping = !still; ctl.dampingFactor = .09; ctl.minDistance = 90; ctl.maxDistance = 1500; ctl.maxPolarAngle = Math.PI * .93; ctl.zoomSpeed = .8;
  let view = 'assembled', anim = null, need = 3;
  const place = v => {
    const W = stage.clientWidth, H = stage.clientHeight, a = W / H, tan = Math.tan(cam.fov * Math.PI / 360), d = Math.max(v.h / 2 / tan / .8, v.w / 2 / (tan * a) / .9), az = v.az * Math.PI / 180, el = v.el * Math.PI / 180;
    const t = new THREE.Vector3(...v.t); return { t, p: t.clone().add(new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d)) };
  };
  function go(name, ms = 1100) {
    const v = VIEWS[name], to = place(v), from = { ...S }, dst = { out: v.out, lid: v.lid || 0, lock: v.lock || 0, ex: v.ex || 0, cx: v.cart ? 1 : 0 }; view = name;
    const p0 = cam.position.clone(), t0 = ctl.target.clone(); reader.visible = !v.cart; show(null);
    document.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === name));
    const s = performance.now(); if (still) ms = 1;
    anim = now => {
      const k = Math.min(1, (now - s) / ms), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      for (const q in dst) S[q] = from[q] + (dst[q] - from[q]) * e; pose(); cam.position.lerpVectors(p0, to.p, e); ctl.target.lerpVectors(t0, to.t, e); if (k >= 1) anim = null;
    }; kick();
  }
  let raf = 0; function kick(n = 3) { need = Math.max(need, n); if (!raf) raf = requestAnimationFrame(loop); }
  function loop(now) { raf = 0; if (document.getElementById('home').hidden) { if (anim) need = 3; return; } if (anim) { anim(now); need = 3; } const moved = ctl.update(); renderer.render(scene, cam); if (anim || moved || --need > 0) raf = requestAnimationFrame(loop); }
  ctl.addEventListener('change', () => kick(2)); ctl.addEventListener('start', () => { anim = null; pose(); show(null); });
  let sized = false;
  const size = () => { const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return; const a0 = cam.aspect; renderer.setSize(W, H, false); cam.aspect = W / H; cam.setViewOffset(W, H, 0, W < 560 ? 32 : 18, W, H); if (!sized || (Math.abs(a0 - cam.aspect) > .02 && !anim)) { const q = place(VIEWS[view]); cam.position.copy(q.p); ctl.target.copy(q.t); } if (!sized) { sized = true; go('assembled', 1500); } kick(); };

  // part names
  const ray = new THREE.Raycaster(), m2 = new THREE.Vector2(); let hot = null, busy = false;
  function show(p) {
    if (p === hot) return; if (hot) hot.mats.forEach(q => q.mt.emissive.set(0)); hot = p;
    if (p && p.info) { p.mats.forEach(q => { q.mt.emissive.set('#0d5f86'); q.mt.emissiveIntensity = .35; }); partBox.replaceChildren(Object.assign(document.createElement('b'), { textContent: p.info[1] }), p.info[2]); }
    partBox.hidden = !(p && p.info); kick();
  }
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect(); m2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(m2, cam);
    const hits = ray.intersectObjects(meshes.filter(m => m.userData.part.isC || reader.visible), false);
    // look through clear parts when something solid is close behind them
    const solid = hits.find(h => h.object.material.opacity > .5), h = hits[0] && solid && (S.ex > .5 || solid.distance - hits[0].distance < 12) ? solid : hits[0]; show(h ? h.object.userData.part : null);
  }
  renderer.domElement.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || busy || anim) return; busy = true; requestAnimationFrame(() => { busy = false; pick(e); }); });
  renderer.domElement.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') show(null); });
  let dn; renderer.domElement.addEventListener('pointerdown', e => dn = [e.clientX, e.clientY]); renderer.domElement.addEventListener('pointerup', e => { if (dn && Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) < 6) pick(e); });
  if (matchMedia('(pointer:coarse)').matches) document.getElementById('hint').textContent = 'Drag to rotate, pinch to zoom, tap a part for its name.';
  document.getElementById('views').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.v); });
  stage.querySelector('.zoom').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cam.position.sub(ctl.target).multiplyScalar(b.dataset.zoom === 'in' ? .8 : 1.25).clampLength(ctl.minDistance, ctl.maxDistance).add(ctl.target); kick(); });
  const theme = () => { const d = document.documentElement.dataset.theme === 'dark'; ground.material.color.set(d ? '#000' : '#33485c'); shade = d ? .5 : .22; pose(); kick(); }; addEventListener('themechange', theme); theme();
  pose(); new ResizeObserver(size).observe(stage); size(); addEventListener('hashchange', () => setTimeout(kick, 30));
  window.__viewer = { go, S, cam, ctl, parts };
}
