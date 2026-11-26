'use strict';
/* DEAD WEIGHT (Hanging Weight, part three, timeline B) — twelve years after the plant closed. A surveyor, a camcorder, five photographs. */
(function () {
  const T = HW.T, W = HW.W, H = HW.H, c = HW.c, A = HW.A, U = HW.U, B = HW.B;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  let M, PU;
  HW.D = { see: 1, susp: 1, spd: 1, wind: 1, stun: 1, pit: 8, mercy: 1 };
  const P = HW.P = { x: 0, z: 0, yaw: 0, pitch: 0, tyaw: 0, tpitch: 0, eye: 1.62, vx: 0, vz: 0, stam: 100, exhaust: false, regenT: 0, flash: true, bob: 0, speed: 0, stepAcc: 0, fd: new THREE.Vector3(0, 0, -1), hidden: false };
  const S = HW.S = { mode: 'load', step: 0, F: {}, timers: [], subQ: [], subT: 0, hintT: 0, objT: 0, holdT: 0, cur: null, t: 0, fade: 0, nolock: false, sens: 1, mx: 0, mIn: false, nv: false, nvB: 100, line: false, target: null, crT: 0, trail: [] };
  const Wt = { x: 0, z: 0, yaw: 0, state: 'off', rig: null, t: 0, nx: 0, nz: 0, thinkT: 0 };
  const K = {};
  const tileOf = v => Math.floor(v / T);
  function zoneAt(x, z) { const k = M.zat(tileOf(x), tileOf(z)); return k ? HW.ZONES[k] : null; }
  const after = (s, fn) => S.timers.push({ t: s, fn });
  function look(y, p) { P.yaw = P.tyaw = y; if (p !== undefined) P.pitch = P.tpitch = p; }
  function pan(x, z) { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); return { pan: clamp((dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw)) / (d + 0.6), -1, 1), gain: clamp(1 - d / 20, 0, 1), d }; }
  function inView(x, z, cm) { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz) + 1e-5; return (dx * -Math.sin(P.yaw) + dz * -Math.cos(P.yaw)) / d > cm; }
  HW.pan = (x, z) => pan(x, z); HW.beamOn = () => false; HW.game = { onSpotted() { }, onLost() { }, hurt() { }, pulledOut() { }, guardUp() { return false; }, onPit() { }, onClimb() { } };
  const store = { set(k, v) { try { localStorage.setItem('hw.' + k, v); } catch (e) { } }, get(k) { try { return localStorage.getItem('hw.' + k); } catch (e) { return null; } } };

  // ---------- UI ----------
  const COL = { WES: '#9aa68a', OFFICE: '#a8a8a8', 'THE LINE': '#c83a30' };
  function say(lines, who) { (Array.isArray(lines) ? lines : [lines]).forEach(l => S.subQ.push({ who: who || '', text: l })); }
  function hint(t, s) { const h = $('hint'); h.textContent = t; h.style.opacity = 1; S.hintT = s || 7; }
  function objective(t) { const o = $('obj'); o.children[1].textContent = t; o.style.opacity = 1; S.objT = 9; }
  function updSubs(dt) {
    if (S.subT > 0) { S.subT -= dt; if (S.subT <= 0) $('sub').innerHTML = ''; }
    else if (S.subQ.length) { const s = S.subQ.shift(); S.subT = (1.9 + s.text.length * 0.05) * (S.subQ.length > 2 ? 0.7 : 1); $('sub').innerHTML = (s.who ? '<i style="color:' + (COL[s.who] || '#9aa68a') + '">' + s.who + ':</i> ' : '') + s.text; const n = Math.min(24, 4 + (s.text.length >> 2)); if (s.who === 'WES') A.radio(n); else if (s.who === 'OFFICE') A.phone(n); else if (s.who === 'THE LINE') A.whisper(0, 0.5); }
    if (S.hintT > 0) { S.hintT -= dt; if (S.hintT <= 0) $('hint').style.opacity = 0; }
    if (S.objT > 0) { S.objT -= dt; if (S.objT <= 0) $('obj').style.opacity = 0.5; }
  }
  function showPaper(html, cls, done) { const sh = $('sheet'); sh.className = 'sheet' + (cls ? ' ' + cls : ''); sh.innerHTML = html; $('paper').classList.add('show'); S.mode = 'paper'; S.paperDone = done || null; A.paper(); }
  function closePaper() { $('paper').classList.remove('show'); S.mode = 'play'; A.paper(); const f = S.paperDone; S.paperDone = null; if (f) f(); }
  function card(title, sub, done) { $('cardT').textContent = title; $('cardS').textContent = sub; $('card').classList.add('show'); S.mode = 'card'; S.cardDone = done; A.punch(); unlockPtr(); }
  function closeCard() { $('card').classList.remove('show'); S.mode = 'play'; lockPtr(); const f = S.cardDone; S.cardDone = null; if (f) f(); }

  // ---------- world ----------
  let crumbs = [], grinder, furnaceMesh, bodyMesh;
  function buildDynamic() {
    const sc = HW.scene;
    for (const d of M.doors) {
      d.ns = !!(M.zat(d.x, d.z - 1) && M.zat(d.x, d.z + 1));
      const tex = d.kind === 'gate' ? 'gate' : d.kind === 'cold' ? 'doorcold' : 'door';
      const g = HW.dynGroup(() => { if (d.ns) B.box(tex, T / 2, 1.1, 0, T - 0.04, 2.2, 0.07, 0, 'fit'); else B.box(tex, 0, 1.1, T / 2, 0.07, 2.2, T - 0.04, 0, 'fit'); });
      g.position.set(d.ns ? d.wx - T / 2 : d.wx, 0, d.ns ? d.wz : d.wz - T / 2); sc.add(g); d.mesh = g;
      d.locked = (d.id === 'exit' || d.id === 'knock') ? 'Rusted solid.' : null;
      d.int = { id: 'door', x: d.wx, y: 1.1, z: d.wz, r: 1.75, label: 'OPEN', hold: 0, on: true, door: d }; M.INT.push(d.int);
    }
    for (let i = 0; i < 8; i++) { const g = HW.dynGroup(() => B.decal('crumb', 0, 0, 0.34, i * 1.3, 0.02), { emis: 0.7 }); g.visible = false; sc.add(g); crumbs.push(g); }
    Wt.rig = HW.makeRig(0xc8d8c8); Wt.rig.root.visible = false; sc.add(Wt.rig.root);
    const hp = M.hopper; grinder = new THREE.Group(); grinder.position.set(hp.x, -1.02, hp.z); const gm = HW.dynMat('m_grinder'); grinder.userData.m = gm;
    for (const n of ['augerA', 'augerB', 'bed']) { const me = new THREE.Mesh(HW.partGeo('grinder', n), gm), pv = HW.MODELS.grinder.parts[n].pivot; me.position.set(pv[0], pv[1], pv[2]); me.frustumCulled = false; grinder.add(me); grinder.userData[n] = me; }
    sc.add(grinder);
    const pl = HW.dynGroup(() => B.box('hazard', 0, 0, 0, 2 * T - 0.04, 0.05, 2 * T - 0.04, 0, 0.8)); pl.position.set(M.plate.x0 + T, 0.03, hp.z); sc.add(pl); S.plateMesh = pl;
    furnaceMesh = HW.dynGroup(() => B.card('fire', 0, -0.5, 0, 1.3, 1.0, -1.571), { emis: 0 }); furnaceMesh.position.set(M.furnace.x - 0.04, M.furnace.y, M.furnace.z); sc.add(furnaceMesh);
    const sl = M.slots[5] || M.slots[0]; bodyMesh = HW.dynGroup(() => HW.humanGeo(0, 0, 0, 0)); bodyMesh.position.set(sl.x, 2.72, sl.z); bodyMesh.rotation.y = sl.rot; bodyMesh.visible = false; sc.add(bodyMesh);
    M.INT.push({ id: 'p_rail', x: c(26), y: 1.5, z: c(13.5), r: 2.4, label: 'PHOTOGRAPH THE RAIL', hold: 0.9, on: false });
    M.INT.push({ id: 'p_grind', x: c(41.4), y: 1.0, z: c(37), r: 2.4, label: 'PHOTOGRAPH THE GRINDER', hold: 0.9, on: false });
    const set = (id, label, hold) => { const o = M.INT.find(o => o.id === id); o.label = label; o.hold = hold; };
    set('clock', 'PHOTOGRAPH THE TIME CLOCK', 0.9); set('scale', 'PHOTOGRAPH THE SCALE', 0.9); set('note_cards', 'PHOTOGRAPH THE CARD RACK', 0.9); set('breaker', 'CUT THE MAINS. FOR GOOD.', 2.6);
  }
  const intr = id => M.INT.find(o => o.id === id);
  function ints(list) { for (const o of M.INT) if (!o.door) o.on = false; list.forEach(id => { const o = intr(id); if (o) o.on = true; }); }
  const STEPS = [
    { o: 'Item 1 of 5: the time clock, reception.', t: [9, 31], i: ['clock'] },
    { o: 'Item 2 of 5: the carcass rail, Cooler 2.', t: [26, 14], i: ['p_rail'] },
    { o: 'Item 3 of 5: the hanging scale, kill floor.', t: [39, 12], i: ['scale'] },
    { o: 'Item 4 of 5: the time card rack, foreman’s office.', t: [40, 30], i: ['note_cards'] },
    { o: 'Item 5 of 5: the grinder, rendering room.', t: [41, 38], i: ['p_grind'] },
    { o: 'Get out. Staff door, the way you came in.', t: [7, 37], i: ['breaker', 'clock'] }
  ];
  function go(n) { S.step = n; S.crT = 0; const st = STEPS[n]; objective(st.o); S.target = st.t; ints(st.i); if (n === 5) { const k = intr('clock'); k.label = 'CLOCK IN'; k.hold = 2.2; } }
  function snap() { A.click(); PU.uFlash.value = 0; S.white = 1; }
  function useInt(o) {
    if (o.door) { const d = o.door; if (d.locked) { say(d.locked, ''); A.rattle(0); return; } d.want = d.want ? 0 : 1; A.latch(0); if (d.want) A.creak(0, 0.08); return; }
    const id = o.id;
    if (id === 'clock' && S.step === 0) { snap(); after(0.6, () => { A.punch(); showPaper('<h3>DUNMORE PROVISIONS<br>TIME CARD</h3><div class="row"><span>NAME</span><span>HALLORAN, R.</span></div><div class="row"><span>POSITION</span><span>—</span></div><div class="row now"><span>TONIGHT</span><span>IN 22:00</span><span>OUT ——</span></div><div style="margin-top:1em;font-size:0.8em">The clock has no power. It printed this while you were framing the shot.<br><br>That is your name. You have never been here. Your father’s brother worked here; nobody in the family says his name.</div>', 'card', () => go(1)); }); return; }
    if (id === 'p_rail') { snap(); bodyMesh.visible = true; after(0.8, () => A.sting(false)); after(1.2, () => say(['Twelve years with no power and the stock has not turned.', 'There were eleven on that rail when I framed it. There are twelve in the picture.'], '')); Wt.state = 'still'; Wt.x = c(18); Wt.z = c(13.6); Wt.yaw = 1.57; hint('CLICK — night vision. It eats the battery.', 7); go(2); return; }
    if (id === 'scale') { snap(); after(0.6, () => showPaper('ITEM 3 — hanging scale, cast iron, serviceable.\n\nThe needle sits at 61.2 kg with nothing on the hook.\n\nYou step closer to read the maker’s plate. The needle does not move.\n\nYou weighed yourself this morning, for the site insurance form.\n\n61.2.', '', () => { say(['sixty-one point two'], 'THE LINE'); go(3); })); return; }
    if (id === 'note_cards') { snap(); after(0.6, () => showPaper('ITEM 4 — time card rack.\n\nOne card. Then, behind it, the same card. Four thousand three hundred and eighty of them.\n\nHALLORAN, W. — IN 22:00 — OUT ——\n\nEvery night for twelve years. The plant has been shut for twelve years.\n\nThe top card is still damp.', '', () => { after(1, () => say(['You on site? Good.'], 'WES')); after(4, () => say(['The line came up short the night it closed. It has been short ever since.', 'It is good to have family in.'], 'WES')); go(4); })); return; }
    if (id === 'p_grind') { snap(); startLine(); return; }
    if (id === 'breaker' && S.step === 5 && !S.F.mains) { S.F.mains = true; A.powerDown(); A.grind(0); S.line = false; for (const m of furnaceMesh.userData.mats) m.uniforms.uEmis.value = 0; Wt.state = 'frozen'; say(['…'], 'WES'); after(2, () => say(['The breaker comes away in your hand. Whatever fed this place, it was not the mains. But it has stopped.'], '')); objective('It has stopped. Walk out.'); intr('breaker').on = false; intr('clock').on = false; return; }
    if (id === 'clock' && S.step === 5) return ending('clock');
  }
  function startLine() {
    S.line = true; A.breakerSnd(); A.grind(0.25); for (const m of furnaceMesh.userData.mats) m.uniforms.uEmis.value = 1.6; A.sting(true);
    say(['short'], 'THE LINE'); after(2.5, () => say(['There you are. Step onto the plate, please. Everything gets weighed.'], 'WES'));
    Wt.state = 'hunt'; Wt.grace = 3.5; Wt.x = c(43); Wt.z = c(35); S.cpEscape = true; go(5);
    after(3, () => hint('He only holds still while you watch him through the camera. CLICK — night vision.', 10));
  }
  function caught() {
    S.mode = 'dead'; A.scream(1, 0); A.chop(); unlockPtr(); A.grind(0);
    card('AT WEIGHT', 'THE LINE MAKES WEIGHT FOR THE FIRST TIME IN TWELVE YEARS.', () => { P.x = c(39); P.z = c(36.5); look(1.57, 0); S.nvB = 100; S.F.mains = false; S.line = true; A.grind(0.25); Wt.state = 'hunt'; Wt.grace = 3.5; Wt.x = c(43); Wt.z = c(35); go(5); });
  }
  function seen() { const got = (store.get('dead.seen') || '').split(',').filter(Boolean); $('seen').textContent = got.length ? 'ENDINGS FOUND ' + got.length + ' / 3' + (got.length < 3 ? '' : '  —  ALL TIMELINES SURVEYED') : ''; return got; }
  function ending(kind) {
    S.mode = 'end'; store.set('dead.ending', kind); const got = seen(); if (got.indexOf(kind) < 0) { got.push(kind); store.set('dead.seen', got.join(',')); } A.grind(0); unlockPtr(); Wt.state = 'off';
    const E = {
      out: ['SURVEY FILED', 'You make the van. You do not look in the mirror.<br><br>The valuation goes in on Monday: plant and fittings, scrap value, less 61.2 kg unaccounted for.<br><br>The fifth photograph shows the grinder. In the fourth, the card rack, there is somebody standing behind you.<br><br><span style="color:#c83a30">You got out. He is still walking the plant. There are two other ways this night ends.</span>'],
      cut: ['DECOMMISSIONED', 'The line stops. The thing in the paper stops with it, mid-step, and does not start again.<br><br>You walk out past him. Up close the sticker on his head has faded to nothing.<br><br>On Monday the scale reads zero.<br><br><span style="color:#c83a30">He is dead. What wore him is not. The decline timeline continues: GROSS WEIGHT.</span>'],
      clock: ['SAME TIME TOMORROW', 'The clock takes your card. IN 22:00.<br><br>The paper comes off his head in one piece, like it was only ever waiting to be handed on. It is still warm. It fits.<br><br>Somebody has to grade what comes down the rail.<br><br><span style="color:#c83a30">A new host. This is the road to the worst ending.</span>']
    }[kind];
    $('endH').textContent = E[0]; $('endTxt').innerHTML = E[1]; $('end').classList.add('show');
  }

  // ---------- the one in the paper ----------
  const dP = new Int16Array(W * H), q = new Int32Array(W * H), N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function bfs(tx, tz, d) { d.fill(-1); if (!M.inb(tx, tz)) return; let h = 0, t = 0; const s = tz * W + tx; d[s] = 0; q[t++] = s; while (h < t) { const i = q[h++], x = i % W, z = (i / W) | 0; for (const [ax, az] of N4) { const nx = x + ax, nz = z + az; if (!M.inb(nx, nz)) continue; const j = nz * W + nx; if (d[j] < 0 && HW.aiPass(nx, nz)) { d[j] = d[i] + 1; q[t++] = j; } } } }
  function updWatcher(dt) {
    const r = Wt.rig; if (Wt.state === 'off') { r.root.visible = false; return; }
    Wt.t += dt; const dx = P.x - Wt.x, dz = P.z - Wt.z, d = Math.hypot(dx, dz);
    const watched = S.nv && d < 22 && inView(Wt.x, Wt.z, 0.55) && HW.los(P.x, P.z, Wt.x, Wt.z);
    let spd = 0;
    if (Wt.state === 'still') { if (d < 5.5 || (S.step >= 4 && !watched)) Wt.state = 'off'; }
    else if (Wt.state === 'hunt') {
      if (d < 1.15) return caught();
      if (!watched && (Wt.grace -= dt) <= 0) {
        Wt.thinkT -= dt; if (Wt.thinkT <= 0) { Wt.thinkT = 0.25; bfs(tileOf(P.x), tileOf(P.z), dP); const tx = tileOf(Wt.x), tz = tileOf(Wt.z), here = dP[tz * W + tx]; let b = null; for (const [ax, az] of N4) { const j = (tz + az) * W + tx + ax; if (M.inb(tx + ax, tz + az) && dP[j] >= 0 && (here < 0 || dP[j] < here)) { b = [tx + ax, tz + az]; break; } } if (here === 0) { Wt.nx = P.x; Wt.nz = P.z; } else if (b) { Wt.nx = c(b[0]); Wt.nz = c(b[1]); } }
        spd = 5.7; const mx = Wt.nx - Wt.x, mz = Wt.nz - Wt.z, ml = Math.hypot(mx, mz); if (ml > 0.05) { const st = Math.min(ml, spd * dt); Wt.x += mx / ml * st; Wt.z += mz / ml * st; Wt.yaw = Math.atan2(mx, mz); }
        const k = M.zat(tileOf(Wt.nx), tileOf(Wt.nz)); if (k === 'D') { const dr = M.doorAt[M.idx(tileOf(Wt.nx), tileOf(Wt.nz))]; if (dr && dr.open < 1) { dr.open = dr.want = 1; } }
        Wt.sT = (Wt.sT || 0) - dt; if (Wt.sT <= 0) { Wt.sT = 0.42; const pn = pan(Wt.x, Wt.z); A.step('conc', 0.3 * pn.gain * pn.gain, pn.pan, true); }
      } else Wt.yaw = Math.atan2(dx, dz);
    }
    r.root.visible = S.nv && Wt.state !== 'off'; r.root.position.set(Wt.x, 0, Wt.z); r.root.rotation.y = Wt.yaw; r.pose(dt, watched ? 0 : spd, spd && !watched ? 'chase' : 'idle', -1, watched ? 0 : Wt.t);
    for (const m of r.mats) m.uniforms.uAmb.value.set(0.25, 0.3, 0.25);
  }

  // ---------- player ----------
  function pickInt() {
    let best = null, bs = 1e9; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    for (const o of M.INT) { if (!o.on) continue; const dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz); if (d > o.r) continue; const dot = (dx * fx + dz * fz) / (d + 1e-4); if (d > 0.55 && dot < 0.5) continue; if (!o.door && !M.losTiles(P.x, P.z, o.x, o.z)) continue; const sc = d - dot * 0.9 + (o.door ? 0.35 : 0); if (sc < bs) { bs = sc; best = o; } }
    return best;
  }
  function updInteract(dt) {
    const pr = $('prompt'), o = pickInt(); if (o !== S.cur) { S.cur = o; S.holdT = 0; }
    if (!o) { pr.style.display = 'none'; return; }
    if (o.door) o.label = o.door.locked ? 'TRY DOOR' : o.door.want ? 'CLOSE' : 'OPEN';
    pr.style.display = 'block'; pr.children[1].textContent = (o.hold ? 'HOLD — ' : '') + o.label; const bar = pr.children[2];
    if (o.hold) { bar.style.display = 'block'; if (K.KeyE) { S.holdT += dt; if (S.holdT >= o.hold) { S.holdT = 0; K.KeyE = false; useInt(o); return; } } else S.holdT = Math.max(0, S.holdT - dt * 2); bar.firstChild.style.width = (100 * S.holdT / o.hold) + '%'; } else bar.style.display = 'none';
  }
  function updPlayer(dt) {
    if (K.ArrowLeft) P.tyaw += dt * 2.2; if (K.ArrowRight) P.tyaw -= dt * 2.2;
    if (S.nolock && S.mIn && Math.abs(S.mx) > 0.8 && document.pointerLockElement !== $('view')) P.tyaw -= Math.sign(S.mx) * (Math.abs(S.mx) - 0.8) / 0.2 * 2.6 * dt;
    const k = Math.min(1, dt * 20); P.yaw += (P.tyaw - P.yaw) * k; P.pitch += (P.tpitch - P.pitch) * k;
    let mx = 0, mz = 0; if (K.KeyW) mz += 1; if (K.KeyS) mz -= 1; if (K.KeyD) mx += 1; if (K.KeyA) mx -= 1;
    const run = !!(K.ShiftLeft || K.ShiftRight) && mz > 0 && !P.exhaust; const sp = run ? 4.7 : 3.1;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    let tx = fx * mz + rx * mx, tz = fz * mz + rz * mx; const tl = Math.hypot(tx, tz); if (tl > 0) { tx = tx / tl * sp; tz = tz / tl * sp; }
    P.vx += (tx - P.vx) * Math.min(1, dt * 10); P.vz += (tz - P.vz) * Math.min(1, dt * 10);
    const ox = P.x, oz = P.z, r = HW.collide(P.x + P.vx * dt, P.z + P.vz * dt, 0.27); P.x = r[0]; P.z = r[1];
    const moved = Math.hypot(P.x - ox, P.z - oz); P.speed = moved / dt;
    if (run && P.speed > 2) { P.stam -= 13 * dt; P.regenT = 1.1; if (P.stam <= 0) { P.stam = 0; P.exhaust = true; } } else { P.regenT -= dt; if (P.regenT <= 0) P.stam = Math.min(100, P.stam + 12 * dt); if (P.stam > 30) P.exhaust = false; }
    P.stepAcc += moved; if (P.stepAcc > (run ? 1.05 : 0.8)) { P.stepAcc = 0; const Z = zoneAt(P.x, P.z); A.step(Z ? Z.step : 'conc', run ? 0.28 : 0.15, 0); }
    P.bob += moved * 6;
    const st = $('stam'); st.style.opacity = P.stam < 99 ? 0.8 : 0; st.firstChild.style.width = P.stam + '%';
    // camcorder battery
    if (S.nv) { S.nvB -= 8.5 * dt; if (S.nvB <= 0) { S.nvB = 0; setNV(false); S.nvLock = true; hint('Battery. Give it a moment.', 3); } } else { S.nvB = Math.min(100, S.nvB + 6.5 * dt); if (S.nvB > 25) S.nvLock = false; }
    const segs = $('batt').children, n = Math.ceil(S.nvB / 20); for (let i = 0; i < 5; i++) segs[i].className = i < n ? '' : 'off'; $('batt').style.opacity = 0.9;
    if (S.step === 5 && S.mode === 'play') { const Z = zoneAt(P.x, P.z); if (Z && Z.name === 'yard' && tileOf(P.z) >= 38) ending(S.F.mains ? 'cut' : 'out'); else if (Z && Z.name === 'breaker' && !S.F.mains && !S.F.hintB) { S.F.hintB = true; hint('The mains. Put your back against the panel and keep the camera on the door.', 8); } else if (Z && Z.name === 'reception' && !S.F.mains && !S.F.hintC) { S.F.hintC = true; hint('The time clock is lit. Your card is still in it.', 6); } }
  }
  function setNV(on) { if (on && (S.nvLock || S.nvB <= 2)) { A.dry(); return; } S.nv = on; $('nv').style.display = on ? 'block' : 'none'; A.click(); }
  function updCrumbs(dt) {
    S.crT -= dt;
    if (S.crT <= 0) { S.crT = 0.5; S.trail = []; if (S.target) { bfs(S.target[0], S.target[1], dP); let i = tileOf(P.z) * W + tileOf(P.x); for (let s = 0; s < 8 && dP[i] > 0; s++) { const x = i % W, z = (i / W) | 0; for (const [ax, az] of N4) { const j = (z + az) * W + x + ax; if (M.inb(x + ax, z + az) && dP[j] === dP[i] - 1) { i = j; break; } } if (s > 0) S.trail.push(i); } Wt.thinkT = 0; } }
    for (let i = 0; i < crumbs.length; i++) { const g = crumbs[i], t = S.trail[i]; if (t === undefined) { g.visible = false; continue; } g.visible = true; g.position.set(c(t % W), 0, c((t / W) | 0)); for (const m of g.userData.mats) { m.uniforms.uEmis.value = 0.45; m.uniforms.uAmb.value.set(0.1, 0.1, 0.1); } }
  }
  function update(dt) {
    S.t += dt;
    for (let i = S.timers.length - 1; i >= 0; i--) { const t = S.timers[i]; t.t -= dt; if (t.t <= 0) { S.timers.splice(i, 1); t.fn(); } }
    updPlayer(dt); if (S.mode !== 'play') return; updInteract(dt); updWatcher(dt); updSubs(dt); updCrumbs(dt);
    for (const d of M.doors) { if (d.open !== d.want) { const dl = d.want - d.open, st = 2.4 * dt; d.open = Math.abs(dl) <= st ? d.want : d.open + Math.sign(dl) * st; } if (d.kind === 'gate') d.mesh.position.y = d.open * 1.95; else d.mesh.rotation.y = (d.ns ? -1 : 1) * d.open * 1.72; const a = HW.ambAt(d.wx, d.wz); HW.setAmb(d.mesh, a[0], a[1], a[2]); }
    S.fade = Math.min(1, S.fade + dt * 0.6);
  }
  function common(dt) {
    U.uTime.value += dt; const cam = HW.camera;
    cam.position.set(P.x, P.eye + Math.sin(P.bob) * 0.035 * clamp(P.speed / 3, 0, 1), P.z); cam.rotation.set(P.pitch, P.yaw, Math.sin(P.bob * 0.5) * 0.01 + Math.sin(S.t * 0.9) * 0.006);
    U.uPower.value = 0; U.uFlI.value += (((P.flash && !S.nv) ? 1.25 : 0) - U.uFlI.value) * Math.min(1, dt * 20);
    const cp = Math.cos(P.pitch); P.fd.set(-Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp); U.uFlDir.value.copy(P.fd); U.uFlPos.value.set(P.x, P.eye - 0.1, P.z);
    U.uEye.value += ((S.nv ? 44 : 1.0) - U.uEye.value) * Math.min(1, dt * 8);
    const Z = zoneAt(P.x, P.z), out = Z && Z.out; U.uFogFar.value += ((out ? 28 : S.nv ? 22 : 16) - U.uFogFar.value) * dt * 2;
    const f = S.line ? 1.2 + Math.sin(S.t * 11) * 0.2 : 0; U.uDynPos.value[1].set(M.hopper.x - 1.4, 1.5, M.hopper.z + 0.6); U.uDynCol.value[1].set(f * 1.5, f * 0.6, f * 0.12); U.uDynCol.value[0].set(0, 0, 0);
    if (S.line) { grinder.userData.augerA.rotation.x += 2.2 * dt; grinder.userData.augerB.rotation.x -= 2.2 * dt; }
    grinder.userData.m.uniforms.uAmb.value.set(0.03 + f * 0.1, 0.02, 0.02); HW.setAmb(S.plateMesh, 0.03 + f * 0.05, 0.03, 0.03); HW.setAmb(bodyMesh, 0.02, 0.025, 0.03);
    if (S.white > 0) S.white -= dt * 3;
    PU.uFade.value = S.fade * (1 + Math.max(0, S.white || 0) * 2.5); PU.uIns.value = S.step >= 5 ? 0.3 : 0.06 + S.step * 0.03; PU.uChase.value = Wt.state === 'hunt' ? 0.4 : 0; PU.uPulse.value = 0.5 + 0.5 * Math.sin(S.t * 6); PU.uCold.value = S.nv ? 0 : 0.35; PU.uFlash.value = 0;
    $('rec').textContent = 'REC ●  ' + new Date(1000 * (79200 + S.t)).toISOString().substr(11, 8) + '   NV ' + Math.round(S.nvB) + '%';
    const wd = Wt.state === 'hunt' ? Math.hypot(P.x - Wt.x, P.z - Wt.z) : 99;
    A.update(dt, { power: 0, outdoor: out, cold: Z && Z.cold, ins: 0.2 + S.step * 0.08, fear: clamp(1 - wd / 12, 0, 1), chase: Wt.state === 'hunt' ? 0.5 : 0, scrape: 0, scrapePan: 0, tired: clamp(1 - P.stam / 60, 0, 1), dead: S.mode === 'title' || S.mode === 'end' || S.mode === 'dead' });
  }
  function tick(dt) { if (S.mode === 'play') update(dt); if (S.mode !== 'load') common(dt); }
  let last = 0;
  function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; tick(dt); HW.render(); }
  HW.step = (sec, h) => { h = h || 1 / 30; for (let t = 0; t < sec; t += h) tick(h); HW.render(); return S.mode; };

  function lockPtr() { const cv = $('view'); try { const p = cv.requestPointerLock && cv.requestPointerLock(); if (p && p.catch) p.catch(() => { S.nolock = true; }); } catch (e) { S.nolock = true; } }
  function unlockPtr() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { } }
  function pause(on) { if (on && S.mode === 'play') { S.mode = 'pause'; $('pause').classList.add('show'); unlockPtr(); } else if (!on && S.mode === 'pause') { $('pause').classList.remove('show'); S.mode = 'play'; lockPtr(); } }
  function begin() {
    S.F = {}; S.timers = []; S.subQ = []; S.nvB = 100; setNVq(false); S.line = false; Wt.state = 'off'; bodyMesh.visible = false; A.grind(0); for (const m of furnaceMesh.userData.mats) m.uniforms.uEmis.value = 0;
    for (const d of M.doors) { d.open = 0; d.want = 0; } P.x = c(7); P.z = c(40.3); look(0, 0); P.vx = P.vz = 0; S.fade = 0; go(0);
    after(1.5, () => say(['Calder Salvage, site survey. Dunmore Provisions, closed twelve years.', 'Five items to photograph for the valuation. Then home.'], ''));
    after(9, () => say(['Battery’s old on that camera, Ros. Don’t sit in night vision.'], 'OFFICE'));
    hint('MOUSE — look.  WASD — move.  E — use.  CLICK — night vision.  F — torch.', 10);
  }
  function setNVq(on) { S.nv = on; $('nv').style.display = on ? 'block' : 'none'; }
  function bind() {
    addEventListener('keydown', e => {
      if (e.code === 'Tab' || e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault(); if (e.repeat) return; K[e.code] = true;
      if (S.mode === 'paper') { if (e.code === 'KeyE' || e.code === 'Escape' || e.code === 'Space') { K.KeyE = false; closePaper(); } return; }
      if (S.mode === 'card' || S.mode === 'dead') { if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') closeCard(); return; }
      if (e.code === 'Escape') return pause(S.mode === 'play');
      if (S.mode !== 'play') return;
      if (e.code === 'KeyF') { P.flash = !P.flash; A.click(); }
      if (e.code === 'KeyV' || e.code === 'KeyQ') setNV(!S.nv);
      if (e.code === 'KeyE' && S.cur && !S.cur.hold) useInt(S.cur);
    });
    addEventListener('keyup', e => { K[e.code] = false; }); addEventListener('blur', () => { for (const k in K) K[k] = false; });
    document.addEventListener('mousemove', e => { const r = $('stage').getBoundingClientRect(); S.mx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); S.mIn = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; if (S.mode !== 'play') return; if (document.pointerLockElement !== $('view') && !S.nolock) return; P.tyaw -= e.movementX * 0.0023 * S.sens; P.tpitch = clamp(P.tpitch - e.movementY * 0.0023 * S.sens, -1.3, 1.3); });
    $('view').addEventListener('mousedown', () => { if (S.mode !== 'play') return; if (document.pointerLockElement !== $('view') && !S.nolock) { lockPtr(); return; } setNV(!S.nv); });
    $('nv').addEventListener('mousedown', () => { if (S.mode === 'play') setNV(!S.nv); });
    $('card').addEventListener('mousedown', closeCard);
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== $('view') && S.mode === 'play' && !S.nolock) pause(true); });
    document.addEventListener('pointerlockerror', () => { S.nolock = true; });
    $('start').onclick = () => { A.init(); $('title').classList.remove('show'); card('TWELVE YEARS LATER', 'TIMELINE B. THE LINE WAS FED. THE PLANT CLOSED.', begin); };
    $('resume').onclick = () => pause(false);
    const toTitle = () => { for (const id of ['pause', 'end']) $(id).classList.remove('show'); $('title').classList.add('show'); S.mode = 'title'; seen(); A.grind(0); setNVq(false); };
    $('restart').onclick = toTitle; $('endBtn').onclick = toTitle;
    $('sens').oninput = e => { S.sens = +e.target.value; }; $('vol').oninput = e => A.setVol(+e.target.value);
  }
  addEventListener('load', () => {
    HW.initGfx($('view')); PU = HW.PU;
    HW.loadTextures(() => HW.loadModels(['grader', 'carcass', 'body', 'barrel', 'shotgun', 'grinder', 'cage', 'scale', 'cart'], () => {
      HW.buildWorld(); M = HW.M; buildDynamic(); bind(); P.x = c(7); P.z = c(40.3); S.mode = 'title'; $('load').style.display = 'none'; seen(); requestAnimationFrame(frame);
    }));
  });
  HW.dbg = { S, P, Wt, K, go, begin() { $('title').classList.remove('show'); $('card').classList.remove('show'); S.mode = 'play'; begin(); }, startLine, setNV, tp(tx, tz, y) { P.x = c(tx); P.z = c(tz); if (y !== undefined) look(y, 0); }, look, state() { return { mode: S.mode, step: S.step, x: +(P.x / T).toFixed(1), z: +(P.z / T).toFixed(1), w: Wt.state, wx: +(Wt.x / T).toFixed(1), wz: +(Wt.z / T).toFixed(1), nv: S.nv, nvB: Math.round(S.nvB), cur: S.cur && S.cur.id, mains: !!S.F.mains }; } };
})();
