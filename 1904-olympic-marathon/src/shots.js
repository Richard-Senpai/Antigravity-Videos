// THE CHAOTIC 1904 OLYMPIC MARATHON — Tall Tale 3D shot list (19 shots synced to ElevenLabs timings).
import * as THREE from 'three';
import { ctx, clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { L, Wd } from './core/timing.js';
import { camera } from './core/engine.js';
import * as WD from './core/world.js';
import * as PR from './core/props.js';
import { Toon, StrayDog, PROPS } from './core/toon.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, k) => a.clone().lerp(b, k);
const talk = (t, on = 1) => (on ? 0.25 + 0.75 * Math.abs(Math.sin(t * 13)) * (0.6 + 0.4 * Math.sin(t * 5.3)) : 0);
const blink = (t, off = 0) => (((t + off) % 3.2) < 0.12 ? 1 : 0);

// Cast: one hat + one neck thing max per character, consistent across all sets
const LOOK = {
  lorz:     { body: '#3E7CC9', pattern: 'bib', bib: '14', patCol: '#C9383E', hat: 'cap', hatCol: '#C9383E', extra: ['mustache'] },
  felix:    { body: '#5BA37A', hat: 'mailcap', hatCol: '#2E4E8A', neck: 'tie', neckCol: '#E2B33C', extra: ['mustache'] },
  taunyane: { body: '#E5984A', pattern: 'bib', bib: '35', patCol: '#2E4E8A', hat: 'none' },
  hicks:    { body: '#E85C5C', pattern: 'bib', bib: '20', patCol: '#2E4E8A', hat: 'none', extra: ['blush'] },
  tr1:      { body: '#4A4560', pattern: 'vest', patCol: '#2A2638', hat: 'boater', hatCol: '#E8C77A', band: '#B5372E', neck: 'bowtie', neckCol: '#E2B33C' },
  tr2:      { body: '#6E8A4F', pattern: 'vest', patCol: '#3D522B', hat: 'bowler', hatCol: '#2A2638', neck: 'tie', neckCol: '#D8343F' },
  official: { body: '#2E3A54', pattern: 'vest', patCol: '#1E2434', hat: 'tophat', hatCol: '#1F1C33', neck: 'bowtie', neckCol: '#D8343F', dots: 1, extra: ['monocle', 'mustache'] },
  r1:       { body: '#7FC8E8', pattern: 'bib', bib: '04', patCol: '#2E4E8A', hat: 'none' },
  r2:       { body: '#B98ACF', pattern: 'bib', bib: '19', patCol: '#D8343F', hat: 'none' },
  r3:       { body: '#F2C230', pattern: 'bib', bib: '27', patCol: '#2E4E8A', hat: 'none' },
};
const person = (k, opts) => new Toon({ ...LOOK[k], extra: [...(LOOK[k].extra || [])] }, opts);

function drawStamp(text, sub, p) {
  if (p <= 0) return;
  const sc = lerp(1.55, 0.88, eo(clamp(p)));
  ctx.save(); ctx.translate(540, 330); ctx.rotate(-0.10); ctx.scale(sc, sc);
  ctx.globalAlpha = clamp(p * 2.2);
  ctx.strokeStyle = '#C9242E'; ctx.lineWidth = 18;
  ctx.fillStyle = 'rgba(255,248,236,0.94)';
  ctx.beginPath(); ctx.roundRect(-410, -104, 820, 208, 22); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 6; ctx.strokeRect(-390, -84, 780, 168);
  ctx.fillStyle = '#C9242E'; ctx.font = '900 100px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, sub ? -14 : 4);
  if (sub) { ctx.font = '900 38px Inter'; ctx.fillText(sub, 0, 56); }
  ctx.restore();
}

function drawZzz(t) {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const ph = ((t * 0.8 + i * 0.33) % 1);
    const x = 580 + i * 52 + Math.sin(t * 3 + i) * 16;
    const y = 650 - ph * 230;
    ctx.globalAlpha = Math.sin(ph * Math.PI);
    ctx.font = `900 ${60 + i * 16}px Inter`; ctx.textAlign = 'center';
    ctx.lineWidth = 12; ctx.strokeStyle = '#1F1C33'; ctx.strokeText('Z', x, y);
    ctx.fillStyle = '#FFFDF4'; ctx.fillText('Z', x, y);
  }
  ctx.restore();
}

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.06);
  const cam = camera(36);
  const LOOKS = {
    street: { bloom: 0.14, aperture: 0.001, maxblur: 0.007 },
    field:  { bloom: 0.2,  aperture: 0.001, maxblur: 0.007 },
    sunset: { bloom: 0.26, aperture: 0.001, maxblur: 0.007 },
  };
  const shoot = (scene, people, from, to, at, at2, k, look, focus) => {
    if (cam.fov !== (look.fov || 36)) { cam.fov = look.fov || 36; cam.updateProjectionMatrix(); }
    cam.position.copy(mix(from, to, k)); cam.lookAt(at2 ? mix(at, at2, k) : at);
    people.forEach((p) => p.face(cam));
    E.render(scene, cam, { ...look, focus: focus ?? cam.position.distanceTo(at2 ? mix(at, at2, k) : at) });
  };

  // ── SET 1: ST. LOUIS MAIN STREET & FINISH ARCH ─────────────────────────
  const ST = WD.mainStreet(E, { cars: false });
  ST.sun.key.target.position.set(0, 0, -2); ST.sun.key.position.set(7, 14, 8);
  const stArch = PR.finishArch('1904 OLYMPICS · ST. LOUIS', 6.4); stArch.position.set(0, 0, -2); ST.scene.add(stArch);
  const stPod = PR.podium(); stPod.position.set(0, 0, -6.2); ST.scene.add(stPod);
  const stCar = PR.roadster('#2C4268'); stCar.position.set(-2.2, 0, -14); ST.scene.add(stCar);
  const stLorz = person('lorz'), stOff = person('official'), stFelix = person('felix'), stTaun = person('taunyane');
  const stHicks = person('hicks'), stTr1 = person('tr1'), stTr2 = person('tr2');
  const stR1 = person('r1'), stR2 = person('r2'), stR3 = person('r3');
  const stCast = [stLorz, stOff, stFelix, stTaun, stHicks, stTr1, stTr2, stR1, stR2, stR3];
  stCast.forEach((p) => ST.scene.add(p.group));
  const hideST = () => { stCast.forEach((p) => (p.group.visible = false)); stCar.visible = false; stPod.visible = false; stArch.setTape(0); };
  const stPeople = () => [...ST.people, ...stCast];

  // ── SET 2: DUSTY MARATHON COUNTRY ROAD + MILE-12 WATER WELL + ROADSTER ─
  const RD = WD.meadow(E, { fenceOn: false, roadClear: [0, 3.1] });
  RD.sun.key.position.set(9, 15, 10); RD.sun.key.target.position.set(0, 0, -6);
  Object.assign(RD.sun.key.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20 }); RD.sun.key.shadow.camera.updateProjectionMatrix();
  const rdTrack = PR.dirtRoad(180, 5.6); RD.scene.add(rdTrack);
  const rdWell = PR.waterWell(); rdWell.position.set(3.9, 0, -7.5); rdWell.rotation.y = -0.35; RD.scene.add(rdWell);
  const rdPost = PR.signpost([['ST. LOUIS 1904', 'r'], ['90°F HEAT', 'l']]); rdPost.position.set(-3.7, 0, -5); RD.scene.add(rdPost);
  const rdCar = PR.roadster('#2C4268'); RD.scene.add(rdCar);
  const rdLorz = person('lorz'), rdHicks = person('hicks'), rdTr1 = person('tr1'), rdTr2 = person('tr2');
  const rdR1 = person('r1'), rdR2 = person('r2'), rdR3 = person('r3');
  const rdCast = [rdLorz, rdHicks, rdTr1, rdTr2, rdR1, rdR2, rdR3];
  rdCast.forEach((p) => RD.scene.add(p.group));
  const hideRD = () => { rdCast.forEach((p) => (p.group.visible = false)); rdCar.visible = false; };

  // ── SET 3: ORCHARD MEADOW + APPLE TREES + STRAY DOG CHASE ──────────────
  const OR = WD.meadow(E, { fenceOn: false, roadClear: [2.6, 2.7] });
  OR.sun.key.position.set(8, 14, 9); OR.sun.key.target.position.set(0, 0, -4);
  Object.assign(OR.sun.key.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20 }); OR.sun.key.shadow.camera.updateProjectionMatrix();
  const orTrack = PR.dirtRoad(160, 4.8); orTrack.position.x = 2.6; OR.scene.add(orTrack);
  [[-3.5, -6.2, 1.25], [-6.2, -10.5, 1.1], [-1.6, -13.0, 1.15], [7.2, -9.5, 1.1]].forEach(([x, z, s]) => {
    const t = PR.appleTree(s); t.position.set(x, 0, z); OR.scene.add(t);
  });
  const orFelix = person('felix'), orTaun = person('taunyane'), orR1 = person('r1'), orR2 = person('r2');
  const dog1 = new StrayDog('#B87A46', { height: 0.92 }), dog2 = new StrayDog('#6E4E36', { height: 0.85 });
  const orCast = [orFelix, orTaun, orR1, orR2, dog1, dog2];
  orCast.forEach((p) => OR.scene.add(p.group));
  const hideOR = () => orCast.forEach((p) => (p.group.visible = false));

  // ── SET 4: PINK SUNSET FINALE ──────────────────────────────────────────
  const SN = WD.meadow(E, { sunset: true, fenceOn: false, roadClear: [0, 3.1] });
  SN.sun.key.position.set(10, 10, 8); SN.sun.key.target.position.set(0, 0, -4);
  SN.scene.add(PR.dirtRoad(140, 5.6));
  const snArch = PR.finishArch('1904 ST. LOUIS MARATHON', 6.4); snArch.position.set(0, 0, -7.8); snArch.setTape(1); SN.scene.add(snArch);
  const snPod = PR.podium(); snPod.position.set(0, 0, -5.6); SN.scene.add(snPod);
  const snCar = PR.roadster('#2C4268'); snCar.position.set(4.5, 0, -6.8); snCar.rotation.y = -0.45; SN.scene.add(snCar);
  const snSign = PR.signpost([['ONLY 14 OF 32', 'r'], ['FINISHED!', 'l']]); snSign.position.set(-4.1, 0, -4.5); SN.scene.add(snSign);
  const snHicks = person('hicks'), snFelix = person('felix'), snTaun = person('taunyane'), snLorz = person('lorz');
  const snR1 = person('r1'), snR2 = person('r2'), snR3 = person('r3');
  const snCast = [snHicks, snFelix, snTaun, snLorz, snR1, snR2, snR3];
  snCast.forEach((p) => SN.scene.add(p.group));

  // ── S01 · L0a: "In 1904, Saint Louis hosted the most..." ───────────────
  const tChaotic = Wd('chaotic', 0) - 0.1;
  { const st = cut(0);
    add({ id: 'S01', at: st, note: 'crane down sunny 1904 St. Louis street toward Olympic finish arch', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); hideST();
      stOff.group.visible = true; stOff.at(1.8, 0, -1.6); stOff.set({ mood: 'proud', armR: [140, 15], talk: talk(t), blink: blink(t) });
      [stR1, stR2, stR3].forEach((r, i) => { r.group.visible = true; r.at(-1.4 + i * 1.1, 0, -10 + k * 5); r.set({ legs: 'run', phase: t * 11 + i, mood: 'happy', armL: [40, 50], armR: [40, 50] }); });
      shoot(ST.scene, stPeople(), V3(0.4, 6.2, 13.5), V3(0.1, 2.2, 4.8), V3(0, 2.5, -2), V3(0, 1.9, -2), k, { ...LOOKS.street, fov: 42 });
      blit();
    } });
    cue(st + 0.05, 'whoosh', { gain: 0.6 }); cue(Wd('four', 0), 'ding', { gain: 0.7 }); }

  // ── S02 · L0b: "...chaotic Olympic marathon ever run." ─────────────────
  { const st = tChaotic;
    add({ id: 'S02', at: st, note: 'chaotic preview: runners flailing while roadster zooms past behind', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); hideST(); stCar.visible = true;
      stCar.position.set(-1.15, 0, lerp(-12.5, -4.2, k)); stCar.update(t, 7, 0);
      stLorz.group.visible = true; stLorz.at(-1.15, 0.88, stCar.position.z - 0.55); stLorz.set({ legs: 'sit', mood: 'smug', armR: [148 + Math.sin(t * 10) * 16, 15] });
      stHicks.group.visible = true; stHicks.at(0.85, 0, lerp(-4.5, -1.8, k)); stHicks.set({ legs: 'run', phase: t * 12, mood: 'dizzy', sweat: 1, lean: 10, armL: [95, 30], armR: [75, 40] });
      stOff.group.visible = true; stOff.at(1.65, 0, -1.5); stOff.set({ mood: 'shock', armL: [130, 15], armR: [130, 15], sweat: 1 });
      shoot(ST.scene, stPeople(), V3(0.9, 1.95, 6.2), V3(0.3, 1.75, 4.4), V3(0.0, 1.3, -3.5), V3(0.0, 1.25, -2.5), k, { ...LOOKS.street, fov: 40 });
      blit();
    } });
    cue(st, 'whoosh'); cue(st + 0.25, 'boing', { gain: 0.7 }); }

  // ── S03 · L1a: "About 32 runners lined up in brutal summer heat," ──────
  const tDusty = Wd('dusty', 1) - 0.1;
  { const st = cut(1), tLined = Wd('lined', 1);
    add({ id: 'S03', at: st, note: 'sweating runners lined up on blazing dusty St. Louis road', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); hideRD();
      const runners = [rdLorz, rdHicks, rdR1, rdR2, rdR3];
      const runStart = seg(t, tLined + 0.5, tDusty);
      runners.forEach((r, i) => {
        r.group.visible = true;
        r.at(-1.4 + i * 0.7, 0, -8.2 + runStart * 3.8 + (i % 2) * 0.45);
        r.set({ legs: runStart > 0.05 ? 'run' : 'stand', phase: t * 11 + i * 1.3, mood: 'worried', sweat: 1, armL: [35, 50], armR: [40, 50], blink: blink(t, i) });
      });
      shoot(RD.scene, rdCast, V3(-1.8, 2.2, 5.8), V3(-0.3, 1.85, 4.4), V3(0.0, 1.35, -7.2), V3(0.0, 1.3, -4.6), k, { ...LOOKS.field, fov: 40 });
      blit();
    } });
    cue(st, 'whoosh'); cue(Wd('thirty-two', 1), 'pop', { gain: 0.65 }); }

  // ── S04 · L1b: "...on dusty roads with barely any water." ──────────────
  { const st = tDusty;
    add({ id: 'S04', at: st, note: 'pan to lone Mile-12 wooden water well; runners shocked', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); hideRD();
      rdR1.group.visible = true; rdR1.at(1.8, 0, -6.5); rdR1.set({ mood: 'shock', sweat: 1, armR: [110, 20], look: [0.6, 0] });
      rdR2.group.visible = true; rdR2.at(0.5, 0, -5.2); rdR2.set({ mood: 'tired', sweat: 1, lean: 12, legs: 'walk', phase: t * 5 });
      shoot(RD.scene, rdCast, V3(-0.2, 1.9, -1.2), V3(1.6, 1.75, -2.5), V3(3.1, 1.45, -7.2), V3(3.6, 1.5, -7.5), k, LOOKS.field);
      blit();
    } });
    cue(st, 'whoosh'); cue(Wd('water', 1), 'plop', { gain: 0.7 }); }

  // ── S05 · L2a: "Fred Lorz cramped up," ─────────────────────────────────
  const tRode = Wd('rode', 2) - 0.08, tHopped = Wd('hopped', 2) - 0.08;
  { const st = cut(2);
    add({ id: 'S05', at: st, note: 'Fred Lorz clutches stomach with cramps on dusty road', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); hideRD();
      rdLorz.group.visible = true; rdLorz.at(0, 0, -4.5);
      rdLorz.set({ mood: 'worried', sweat: 1, lean: 14, bob: 22, armL: [25, -45], armR: [25, -45], legs: 'stand' });
      rdR1.group.visible = true; rdR1.at(-1.6, 0, -6 + k * 3); rdR1.set({ legs: 'run', phase: t * 9, mood: 'tired', sweat: 1 });
      shoot(RD.scene, rdCast, V3(1.2, 1.75, -0.5), V3(0.4, 1.55, -1.7), V3(0, 1.15, -4.5), null, k, LOOKS.field);
      blit();
    } });
    cue(st, 'whoosh'); cue(Wd('cramped', 2), 'boing', { gain: 0.7 }); }

  // ── S06 · L2b: "...rode roughly 11 miles in a car," ────────────────────
  { const st = tRode;
    add({ id: 'S06', at: st, note: 'smug Fred cruises in open-top 1904 roadster waving past tired runners', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); hideRD(); rdCar.visible = true;
      const cz = lerp(-12, -2.2, k); rdCar.position.set(0.3, 0, cz); rdCar.update(t, 7, 0);
      rdLorz.group.visible = true; rdLorz.at(0.3, 0.88, cz - 0.55);
      rdLorz.set({ legs: 'sit', mood: 'smug', armR: [148 + Math.sin(t * 11) * 18, 12], armL: [40, 20], look: [-0.3, 0], blink: blink(t) });
      rdR2.group.visible = true; rdR2.at(-1.8, 0, -6.5); rdR2.set({ mood: 'shock', sweat: 1, armL: [110, 15], look: [0.7, 0] });
      rdR3.group.visible = true; rdR3.at(-1.9, 0, -10); rdR3.set({ mood: 'angry', sweat: 1, armR: [135, 10] });
      shoot(RD.scene, rdCast, V3(-2.4, 2.15, cz + 6.2), V3(-1.4, 1.95, cz + 4.8), V3(0.1, 1.45, cz), null, k, LOOKS.field);
      blit();
    } });
    cue(st, 'whoosh'); cue(st + 0.1, 'chug', { dur: tHopped - st - 0.1, gain: 0.65 }); cue(Wd('car', 2), 'pop', { gain: 0.7 }); }

  // ── S07 · L2c: "...hopped out near the end, and crossed first as a joke." ──
  { const st = tHopped, tCross = Wd('crossed', 2);
    add({ id: 'S07', at: st, note: 'car smokes behind; Fred jogs across St. Louis finish tape grinning', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); hideST(); stCar.visible = true;
      stCar.position.set(-2.3, 0, -9.5); stCar.update(t, 0, 1);
      stLorz.group.visible = true;
      const lz = lerp(-5.5, -0.5, k); stLorz.at(0, 0, lz);
      const broke = seg(t, tCross - 0.05, tCross + 0.35); stArch.setTape(broke);
      stLorz.set({ legs: 'run', phase: t * 11, mood: t > tCross ? 'laugh' : 'smug', armL: [135, 20], armR: [135, 20], blink: blink(t) });
      stOff.group.visible = true; stOff.at(2.1, 0, -1.5); stOff.set({ mood: 'happy', armR: [140, 15] });
      shoot(ST.scene, stPeople(), V3(1.1, 1.85, 4.8), V3(0.3, 1.65, 2.9), V3(0, 1.35, -2.2), V3(0, 1.25, -1.2), k, LOOKS.street);
      blit();
    } });
    cue(st, 'whoosh'); cue(st + 0.1, 'thud', { gain: 0.65 }); cue(tCross, 'ding', { gain: 0.8 }); }

  // ── S08 · L3a: "Officials cheered, right up until..." ──────────────────
  const tDisq = Wd('disqualified', 3) - 0.1;
  { const st = cut(3);
    add({ id: 'S08', at: st, note: 'official cheers handing Fred gold medal on podium #1', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); hideST(); stPod.visible = true; stArch.setTape(1);
      stLorz.group.visible = true; stLorz.at(0, 0.96, -6.2); stLorz.set({ mood: 'proud', armL: [135, 25], armR: [135, 25], holdR: PROPS.medal, v: 'm', blink: blink(t) });
      stOff.group.visible = true; stOff.at(1.25, 0, -5.8); stOff.set({ mood: 'laugh', armL: [135, 15], armR: [135, 15], talk: talk(t) });
      shoot(ST.scene, stPeople(), V3(0.8, 2.15, 1.4), V3(0.5, 2.0, 0.2), V3(0.55, 1.65, -6.0), null, k, { ...LOOKS.street, fov: 38 });
      blit();
    } });
    cue(st, 'whoosh'); cue(Wd('cheered', 3), 'pop', { gain: 0.7 }); }

  // ── S09 · L3b: "...they disqualified him." (big red DISQUALIFIED stamp) ──
  { const st = tDisq, wD = Wd('disqualified', 3);
    add({ id: 'S09', at: st, note: 'official angry, Fred shocked, giant DISQUALIFIED stamp slams in', draw(lt, d, t, blit) {
      const k = eo(clamp(lt / d)); hideST(); stPod.visible = true; stArch.setTape(1);
      stLorz.group.visible = true; stLorz.at(0, 0.96, -6.2); stLorz.set({ mood: 'shock', sweat: 1, armL: [120, -20], armR: [120, -20] });
      stOff.group.visible = true; stOff.at(1.25, 0, -5.8); stOff.set({ mood: 'angry', armL: [125, 10], talk: talk(t) });
      const shake = t > wD && t < wD + 0.35 ? Math.sin(t * 85) * 0.08 * (1 - (t - wD) / 0.35) : 0;
      shoot(ST.scene, stPeople(), V3(0.5 + shake, 2.05, 0.4), V3(0.45 + shake, 1.95, -0.4), V3(0.5, 1.65, -6.0), null, k, { ...LOOKS.street, fov: 38 });
      blit();
      drawStamp('DISQUALIFIED', 'NO CARS ALLOWED', seg(t, wD - 0.02, wD + 0.22));
    } });
    cue(wD, 'stamp', { gain: 0.95 }); cue(wD + 0.15, 'boing', { gain: 0.65 }); }

  // ── S10 · L4a: "A Cuban postman ran in cut-off street pants," ──────────
  const tStopped = Wd('stopped', 4) - 0.08, tNap = Wd('took', 4) - 0.08;
  { const st = cut(4);
    add({ id: 'S10', at: st, note: 'cheerful Cuban postman Felix Carvajal trots happily down country road', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); hideOR();
      orFelix.group.visible = true; orFelix.at(2.4, 0, lerp(-11, -3.5, k));
      orFelix.set({ legs: 'run', phase: t * 10, mood: 'happy', armL: [40, 55], armR: [130 + Math.sin(t * 8) * 15, 15], blink: blink(t) });
      orR1.group.visible = true; orR1.at(3.5, 0, -7.5); orR1.set({ legs: 'walk', phase: t * 5, mood: 'tired', sweat: 1 });
      shoot(OR.scene, orCast, V3(0.4, 1.85, 1.8), V3(1.1, 1.65, 0.2), V3(2.4, 1.15, lerp(-9, -3.5, k)), null, k, LOOKS.field);
      blit();
    } });
    cue(st, 'whoosh'); cue(st + 0.25, 'chirp', { dur: 0.9, gain: 0.55 }); }

  // ── S11 · L4b: "...stopped to eat orchard apples, got cramps," ─────────
  { const st = tStopped, tCramp = Wd('cramps', 4);
    add({ id: 'S11', at: st, note: 'Felix eats rotten green orchard apple under tree, gets cramps', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); hideOR();
      orFelix.group.visible = true; orFelix.at(-2.2, 0, -3.6);
      const sick = t > tCramp - 0.1;
      orFelix.set({
        mood: sick ? 'dizzy' : 'happy',
        sweat: sick ? 1 : 0,
        lean: sick ? 12 : 0,
        armR: sick ? [35, -75] : [95, 95],
        armL: sick ? [35, -75] : [30, 15],
        holdR: PROPS.apple, v: sick ? 's' : 'e',
        talk: sick ? 0 : talk(t),
      });
      shoot(OR.scene, orCast, V3(-0.3, 1.8, 1.6), V3(-0.9, 1.55, 0.2), V3(-2.2, 1.25, -3.6), null, k, LOOKS.field);
      blit();
    } });
    cue(st, 'whoosh'); cue(Wd('apples', 4), 'plop', { gain: 0.7 }); cue(tCramp, 'boing', { gain: 0.75 }); }

  // ── S12 · L4c: "...and took a nap." ────────────────────────────────────
  { const st = tNap;
    add({ id: 'S12', at: st, note: 'Felix naps peacefully under orchard apple tree with floating Zzz', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); hideOR();
      orFelix.group.visible = true; orFelix.at(-2.3, 0, -3.8);
      orFelix.set({ legs: 'sit', mood: 'tired', lean: -8, armL: [15, 20], armR: [15, 20], blink: 1 });
      orR2.group.visible = true; orR2.at(2.5, 0, lerp(-10, -2, k)); orR2.set({ legs: 'run', phase: t * 11, mood: 'worried', sweat: 1 });
      shoot(OR.scene, orCast, V3(-0.9, 1.5, 0.2), V3(-1.3, 1.35, -0.7), V3(-2.3, 0.95, -3.8), null, k, LOOKS.field);
      blit();
      drawZzz(t);
    } });
    cue(st, 'whoosh'); cue(st + 0.15, 'tock', { gain: 0.55 }); }

  // ── S13 · L5: "And somehow still finished fourth." ─────────────────────
  { const st = cut(5), t4th = Wd('fourth', 5);
    add({ id: 'S13', at: st, note: 'Felix crosses St. Louis finish smiling and holds up 4TH badge', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); hideST(); stArch.setTape(1);
      stFelix.group.visible = true; stFelix.at(0, 0, lerp(-5.0, -1.8, k));
      stFelix.set({ legs: k < 0.7 ? 'run' : 'stand', bob: k < 0.7 ? 0 : -14, phase: t * 11, mood: 'laugh', armL: [135, 20], armR: [50, 125], holdR: PROPS.badge('4TH', '#F2C230'), v: '4th' });
      stOff.group.visible = true; stOff.at(1.9, 0, -2.0); stOff.set({ mood: 'shock', sweat: 1 });
      shoot(ST.scene, stPeople(), V3(-0.8, 1.8, 4.6), V3(0.0, 1.7, 3.0), V3(0.15, 1.25, -2.2), null, k, { ...LOOKS.street, fov: 38 });
      blit();
    } });
    cue(st, 'whoosh'); cue(t4th, 'ding', { gain: 0.85 }); }

  // ── S14 · L6a: "Len Taunyane got chased roughly a mile off course by stray dogs," ──
  const tYet = Wd('yet', 6) - 0.08;
  { const st = cut(6);
    add({ id: 'S14', at: st, note: 'Len Taunyane sprints off road across meadow chased by two barking stray dogs', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); hideOR();
      const px = lerp(1.4, -1.4, k), pz = -2.6;
      orTaun.group.visible = true; orTaun.at(px, 0, pz);
      orTaun.set({ legs: 'run', phase: t * 16, mood: 'shock', sweat: 1, lean: -8, armL: [130, 25], armR: [130, 25], look: [0.6, 0] });
      dog1.group.visible = true; dog1.at(px + 1.15, 0, pz - 0.15); dog1.set({ phase: t * 17, bark: 1, flip: true });
      dog2.group.visible = true; dog2.at(px + 2.05, 0, pz - 0.55); dog2.set({ phase: t * 17 + 1.8, bark: 1, flip: true });
      shoot(OR.scene, orCast, V3(1.8, 2.0, 5.5), V3(-0.7, 1.85, 5.0), V3(px + 0.65, 1.0, pz), null, k, { ...LOOKS.field, fov: 40 });
      blit();
    } });
    cue(st, 'whoosh'); cue(Wd('chased', 6), 'boing', { gain: 0.7 }); cue(Wd('dogs', 6), 'chirp', { dur: 0.8, gain: 0.65 }); }

  // ── S15 · L6b: "...yet still came in ninth." ───────────────────────────
  { const st = tYet, t9 = Wd('ninth', 6);
    add({ id: 'S15', at: st, note: 'Len Taunyane grins proudly at finish holding 9TH badge', draw(lt, d, t, blit) {
      const k = eo(clamp(lt / d)); hideST(); stArch.setTape(1);
      stTaun.group.visible = true; stTaun.at(0, 0, -2.0);
      stTaun.set({ mood: 'proud', armL: [35, 20], armR: [50, 125], holdR: PROPS.badge('9TH', '#7FC8E8'), v: '9th', blink: blink(t) });
      shoot(ST.scene, stPeople(), V3(0.5, 1.75, 3.6), V3(0.1, 1.7, 2.5), V3(0.1, 1.3, -2.0), null, k, { ...LOOKS.street, fov: 38 });
      blit();
    } });
    cue(st, 'whoosh'); cue(t9, 'ding', { gain: 0.8 }); }

  // ── S16 · L7a: "And the real winner, Thomas Hicks? His trainers gave him..." ──
  const tRaw = Wd('raw', 7) - 0.1;
  { const st = cut(7);
    add({ id: 'S16', at: st, note: 'exhausted Thomas Hicks wobbles on dusty road as trainers rush in', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); hideRD();
      rdHicks.group.visible = true; rdHicks.at(0, 0, -4.5);
      rdHicks.set({ legs: 'walk', phase: t * 4, mood: 'dizzy', sweat: 1, lean: Math.sin(t * 4) * 10 });
      rdTr1.group.visible = true; rdTr1.at(lerp(-2.2, -0.85, k), 0, -4.4); rdTr1.set({ legs: 'run', phase: t * 10, mood: 'worried', armR: [75, 20] });
      rdTr2.group.visible = true; rdTr2.at(lerp(2.2, 0.85, k), 0, -4.4); rdTr2.set({ legs: 'run', phase: t * 10 + 1, mood: 'sly', armL: [75, 20] });
      shoot(RD.scene, rdCast, V3(0.4, 1.85, 2.8), V3(0.0, 1.7, 1.8), V3(0, 1.25, -4.5), null, k, { ...LOOKS.field, fov: 40 });
      blit();
    } });
    cue(st, 'whoosh'); cue(Wd('Hicks', 7), 'pop', { gain: 0.65 }); }

  // ── S17 · L7b: "...raw eggs, brandy, and tiny doses of poison." ────────
  { const st = tRaw, tBrand = Wd('brandy', 7), tPois = Wd('poison', 7);
    add({ id: 'S17', at: st, note: 'trainers hold raw egg, brandy, and poison bottle while Hicks goes dizzy', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); hideRD();
      rdHicks.group.visible = true; rdHicks.at(0, 0, -4.5);
      rdHicks.set({ mood: t > tPois - 0.1 ? 'dizzy' : 'shock', sweat: 1, bob: t > tPois ? Math.sin(t * 20) * 8 : 0 });
      rdTr1.group.visible = true; rdTr1.at(-0.85, 0, -4.4);
      rdTr1.set({ mood: 'smug', armL: [50, 125], armR: [50, 125], holdL: PROPS.egg, holdR: PROPS.bottle('BRANDY', '#B86B2A'), v: 'eb' });
      rdTr2.group.visible = true; rdTr2.at(0.85, 0, -4.4);
      const liftP = t > tPois - 0.2;
      rdTr2.set({ mood: 'sly', armL: liftP ? [85, 115] : [55, 120], armR: [15, 20], holdL: PROPS.bottle('POISON', '#2F6B3F'), v: liftP ? 'p1' : 'p0' });
      shoot(RD.scene, rdCast, V3(0.0, 1.7, 2.6), V3(0.0, 1.6, 1.9), V3(0, 1.2, -4.5), null, k, { ...LOOKS.field, fov: 40 });
      blit();
    } });
    cue(tRaw, 'plop', { gain: 0.7 }); cue(tBrand, 'plop', { gain: 0.7 }); cue(tPois, 'boing', { gain: 0.85 }); }

  // ── S18 · L8: "They practically propped him across the finish line." ───
  { const st = cut(8), tFin = Wd('finish', 8);
    add({ id: 'S18', at: st, note: 'both trainers carry dizzy Hicks off the ground across finish tape for gold', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d)); hideST();
      const hz = lerp(-5.4, -2.0, k);
      stArch.setTape(seg(t, tFin - 0.1, tFin + 0.3));
      stHicks.group.visible = true; stHicks.at(0, 0.26, hz);
      stHicks.set({ legs: 'jump', mood: 'dizzy', sweat: 1, lean: Math.sin(t * 7) * 6, armL: [85, -35], armR: [85, -35], holdR: t > tFin ? PROPS.medal : null, v: t > tFin ? 'g' : 'n' });
      stTr1.group.visible = true; stTr1.at(-0.85, 0, hz + 0.08); stTr1.set({ legs: 'walk', phase: t * 8, mood: 'worried', sweat: 1, armR: [110, 15] });
      stTr2.group.visible = true; stTr2.at(0.85, 0, hz + 0.08); stTr2.set({ legs: 'walk', phase: t * 8 + 3, mood: 'worried', sweat: 1, armL: [110, 15] });
      stOff.group.visible = true; stOff.at(2.1, 0, -1.8); stOff.set({ mood: 'shock', sweat: 1 });
      shoot(ST.scene, stPeople(), V3(-0.5, 1.85, 5.2), V3(0.2, 1.7, 4.0), V3(0, 1.3, -2.5), null, k, { ...LOOKS.street, fov: 40 });
      blit();
    } });
    cue(st, 'whoosh'); cue(tFin, 'ding', { gain: 0.85 }); }

  // ── S19 · L9: "Over half dropped out, making it the wildest footrace in Olympic history." ──
  { const st = cut(9);
    add({ id: 'S19', at: st, note: 'pink sunset finale: Hicks on podium with gold, Felix 4th, exhausted runners & smoking car', draw(lt, d, t, blit) {
      const k = eio(clamp(lt / d));
      snCar.update(t, 0, 1);
      snHicks.at(0, 0.96, -5.6); snHicks.set({ mood: 'dizzy', armR: [135, 25], holdR: PROPS.medal, v: 'g', blink: blink(t) });
      snFelix.at(-1.3, 0.66, -5.6); snFelix.set({ mood: 'laugh', armL: [50, 125], holdL: PROPS.badge('4TH', '#F2C230'), v: '4' });
      snTaun.at(1.3, 0.5, -5.6); snTaun.set({ mood: 'happy', armR: [140 + Math.sin(t * 7) * 14, 15], blink: blink(t, 1) });
      snLorz.at(3.6, 0, -5.2); snLorz.set({ mood: 'sly', armL: [50, 15], look: [-0.5, 0] });
      snR1.at(-2.8, 0, -3.5); snR1.set({ legs: 'sit', mood: 'tired', sweat: 1, lean: -10 });
      snR2.at(2.5, 0, -3.2); snR2.set({ legs: 'sit', mood: 'tired', sweat: 1, lean: 10 });
      snR3.at(-1.4, 0, -2.6); snR3.set({ legs: 'sit', mood: 'dizzy', sweat: 1 });
      shoot(SN.scene, snCast, V3(0.3, 1.9, 2.6), V3(0.0, 3.4, 5.8), V3(0, 1.5, -5.6), V3(0, 1.95, -5.6), k, { ...LOOKS.sunset, fov: 42 });
      blit();
    } });
    cue(st, 'whoosh'); cue(Wd('Olympic', 9), 'ding', { gain: 0.8 }); }

  return { shots: S, cues: CUES };
}
