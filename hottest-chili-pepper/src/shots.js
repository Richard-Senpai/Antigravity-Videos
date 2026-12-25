// WHAT HAPPENS IF YOU EAT THE WORLD'S HOTTEST CHILI PEPPER? — Deep Dive 3D shot list (QA-polished).
// Real world (kitchen) → X-ray (heat alarm & racing heart) → Inside blood vessel (adrenaline & endorphins) → Back out (water vs milk).
import * as THREE from 'three';
import { clamp, lerp, seg, eo, eio, eob } from './core/lib.js';
import { L, Wd } from './core/timing.js';
import { camera } from './core/engine.js';
import { Human } from './core/human.js';
import * as SETS from './core/sets.js';
import { label, pill, warning } from './core/look2d.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);
const D = THREE.MathUtils.degToRad;
function screen(p, cam) { const v = p.clone().project(cam); return [(v.x + 1) / 2 * 1080, (1 - v.y) / 2 * 1920]; }

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);
  const cam = camera(30);
  const KLOOK = { aperture: 0.003, maxblur: 0.01, bloom: 0.22 };
  const XLOOK = { aperture: 0.0015, bloom: 0.55, bloomThreshold: 0.4, vignette: 0.45 };
  const VLOOK = { aperture: 0.0045, maxblur: 0.01, bloom: 0.44, bloomThreshold: 0.55, focus: 3.2 };

  // ── THE 3D WORLDS ───────────────────────────────────────────────────────
  const LOOK = { skin: '#D49A73', shirt: '#E07A38', pants: '#2C3446', shoes: '#EFEFEF', hair: '#231A15', iris: '#3A281C' };
  const K = SETS.kitchen(E), hero = new Human(LOOK); hero.group.position.set(0.1, 0, -0.6); K.scene.add(hero.group);
  const pepper = SETS.chiliPepper(); pepper.position.set(0, -0.34, 0.035); hero.arm.R.el.add(pepper);
  const waterG = SETS.drinkGlass('water'); waterG.position.set(0, -0.34, 0.04); hero.arm.R.el.add(waterG);
  const milkG = SETS.drinkGlass('milk'); milkG.position.set(0, -0.34, 0.04); hero.arm.R.el.add(milkG);

  const X = SETS.xrayStage(E), xh = new Human(LOOK), xmat = SETS.xrayMaterial(); xh.setBodyMaterial(xmat);
  const I = SETS.insides(); xh.spine.add(I.group); X.scene.add(xh.group);
  const VS = SETS.vessel(E);

  const CYAN = new THREE.Color('#4FD1E8'), HOT = new THREE.Color('#FF4B2B'), RED = new THREE.Color('#FF2424');
  const STOMACH_PINK = new THREE.Color('#E87A8C'), STOMACH_HOT = new THREE.Color('#FF5A1F');
  const chest = (h, k) => h.parts[0].scale.set(1 + 0.03 * k, 1 + 0.012 * k, 1 + 0.07 * k);
  const lungs = (k) => I.lungs.forEach((l) => l.scale.set(1 + 0.1 * k, 1 + 0.08 * k, 1 + 0.1 * k));
  const reset = () => {
    hero.pose({}); chest(hero, 0); xh.pose({}); chest(xh, 0); lungs(0);
    I.heart.scale.setScalar(1); I.heart.material.emissiveIntensity = 0.18;
    I.stomach.material.color.copy(STOMACH_PINK); I.stomach.material.emissive.copy(STOMACH_PINK); I.stomach.material.emissiveIntensity = 0.18;
    xmat.uniforms.uCol.value.copy(CYAN);
    pepper.visible = false; waterG.visible = false; milkG.visible = false;
  };
  const kitchenRender = (focus, extra = {}) => E.render(K.scene, cam, { ...KLOOK, focus, ...extra });
  const FACE = V3(0.1, 1.66, -0.6);
  const d_est = (i, j) => Math.max(0.5, cut(j) - cut(i) - 0.3);

  // Keep a handheld prop oriented upright in world space regardless of arm pitch
  const uprightProp = (obj, shX, elX, shZ = 0, extraZ = 0) => {
    obj.rotation.set(D(shX + elX), 0, -D(shZ) + extraZ);
  };

  // ── 1 · HOOK: hero lifts sculpted crimson 3D chili pepper into center frame ──
  {
    const st = cut(0), eat = Wd('eat', 0) - st, hot = Wd('hottest', 0) - st;
    add({ id: 'S01', at: st, note: 'kitchen close-up: hero holds glowing crimson 3D chili pepper in frame', draw(lt, d, t, blit) {
      reset(); pepper.visible = true;
      const lift = eio(seg(lt, 0.05, eat + 0.55));
      const wide = eo(seg(lt, eat, eat + 0.6));
      const shX = lerp(36, 62, lift), shY = lerp(-28, -36, lift), shZ = lerp(-8, -16, lift), elX = lerp(52, 76, lift);
      hero.pose({
        head: [lerp(6, -3, wide), lerp(6, -2, lift), 0],
        shR: [shX, shY, shZ],
        elR: elX,
        lid: lerp(0, -0.35, wide),
        look: [lerp(4, 0, lift), lerp(5, 0, wide)],
      });
      uprightProp(pepper, shX, elX, shZ, 0.35);
      chest(hero, 0.25 * wide);
      cam.position.copy(lerpV(V3(0.42, 1.62, 1.18), V3(0.24, 1.6, 0.82), eio(lt / d)));
      cam.lookAt(V3(0.1, 1.5, -0.55));
      kitchenRender(cam.position.distanceTo(V3(0.1, 1.5, -0.55))); blit();
      pill('2.69M SHU', 540, 1220, lt > hot - 0.1 ? eob(seg(lt, hot - 0.1, hot + 0.2)) : 0, '#FF6B4A');
    } });
    cue(st + 0.2, 'pop', { gain: 0.5 }); cue(st + hot, 'pop', { gain: 0.7 });
  }

  // ── 2 · X-RAY: capsaicin floods receptors down mouth/throat ─────────────
  {
    const st = cut(1), cap = Wd('capsaicin', 1) - st;
    add({ id: 'S02', at: st, note: 'x-ray upper torso: capsaicin warms throat & stomach, TRPV1 label over chest', draw(lt, d, t, blit) {
      reset();
      const heat = eio(seg(lt, cap - 0.2, d));
      I.stomach.material.color.copy(STOMACH_PINK).lerp(STOMACH_HOT, heat * 0.8);
      I.stomach.material.emissive.copy(STOMACH_PINK).lerp(STOMACH_HOT, heat);
      I.stomach.material.emissiveIntensity = 0.2 + heat * 0.9;
      xmat.uniforms.uCol.value.copy(CYAN).lerp(HOT, heat * 0.35);
      xh.pose({ head: [4, -8 + Math.sin(lt * 1.4) * 3, 0], lid: -0.2 });
      cam.position.copy(lerpV(V3(0.62, 1.54, 1.62), V3(0.28, 1.48, 1.14), eio(lt / d)));
      cam.lookAt(0, 1.42, 0);
      E.render(X.scene, cam, { ...XLOOK, focus: cam.position.distanceTo(V3(0, 1.42, 0)) }); blit();
      const [lx, ly] = screen(V3(0.02, 1.46, 0.06), cam);
      // Place label cleanly over lower torso so it NEVER overlaps chin/face
      label('TRPV1 SENSORS', 720, 1140, lx, ly, lt > cap - 0.1 ? eob(seg(lt, cap - 0.1, cap + 0.25)) : 0);
    } });
    cue(st, 'whoosh'); cue(st + cap, 'pop', { gain: 0.65 });
  }

  // ── 3 · X-RAY HEAT ALARM: mouth & chest flare fiery orange-red ──────────
  {
    const st = cut(2), fire = Wd('fire', 2) - st;
    add({ id: 'S03', at: st, note: 'x-ray body flares hot red-orange on "fire", hero recoils', draw(lt, d, t, blit) {
      reset();
      const ramp = eio(seg(lt, 0.1, fire + 0.3));
      const pulse = 0.5 + 0.5 * Math.sin(lt * 8);
      xmat.uniforms.uCol.value.copy(CYAN).lerp(HOT, 0.35 + ramp * (0.45 + 0.2 * pulse));
      I.stomach.material.emissive.copy(STOMACH_HOT); I.stomach.material.emissiveIntensity = 0.5 + ramp * 1.1;
      xh.pose({ head: [-8 * ramp, Math.sin(lt * 2.5) * 6, 0], spine: [-4 * ramp, 0, Math.sin(lt * 11) * 0.8 * ramp], lid: -0.4 });
      cam.position.copy(lerpV(V3(-0.45, 1.56, 1.75), V3(-0.18, 1.54, 1.18), eio(lt / d)));
      cam.lookAt(0, 1.42, 0);
      E.render(X.scene, cam, { ...XLOOK, bloom: 0.72, focus: cam.position.distanceTo(V3(0, 1.42, 0)) }); blit();
      pill('HEAT SIGNAL ↑', 540, 1200, eob(seg(lt, 0.25, 0.55)), '#FF6B4A');
    } });
    cue(st, 'whoosh'); cue(st + 0.25, 'alarm', { dur: d_est(2, 3), gain: 0.5 });
  }

  // ── 4 · NOTHING BURNING, BRAIN HITS PANIC ───────────────────────────────
  {
    const st = cut(3), panic = Wd('panic', 3) - st;
    add({ id: 'S04', at: st, note: 'x-ray orbit: NO ACTUAL BURN over torso, swaps to PANIC MODE on "panic"', draw(lt, d, t, blit) {
      reset();
      const pan = eio(seg(lt, panic - 0.2, panic + 0.35));
      const pulse = 0.5 + 0.5 * Math.sin(lt * 10);
      xmat.uniforms.uCol.value.copy(CYAN).lerp(RED, pan * (0.65 + 0.35 * pulse));
      xh.pose({ head: [2 - 6 * pan, lerp(-10, 8, eio(lt / d)), Math.sin(lt * 12) * 1.1 * pan], lid: lerp(-0.15, -0.42, pan) });
      const a = lerp(-0.32, 0.28, eio(lt / d));
      cam.position.set(Math.sin(a) * 1.6, 1.52, Math.cos(a) * 1.6);
      cam.lookAt(0, 1.42, 0);
      E.render(X.scene, cam, { ...XLOOK, bloom: 0.55 + 0.25 * pan, focus: 1.6 }); blit();
      // Keep pills cleanly over torso (y = 1200), never over face
      if (lt < panic - 0.1) pill('NO ACTUAL BURN', 540, 1200, eob(seg(lt, 0.15, 0.45)), '#7CEEFF');
      else pill('PANIC MODE', 540, 1200, eob(seg(lt, panic - 0.1, panic + 0.18)), '#FF4D4D');
    } });
    cue(st, 'whoosh'); cue(st + 0.2, 'pop', { gain: 0.5 }); cue(st + panic, 'slam', { gain: 0.7 });
  }

  // ── 5a · HEART STARTS RACING (tight 3D heart close-up) ──────────────────
  const adren = Wd('adrenaline', 4) - 0.08;
  {
    const st = cut(4), beats = [];
    let bt = 0.1, gap = 0.42;
    while (st + bt < adren) { beats.push(bt); bt += gap; gap = Math.max(0.24, gap * 0.86); }
    const pulse = (lt) => beats.reduce((a, b) => Math.max(a, lt >= b ? Math.exp(-(lt - b) * 12) : 0), 0);
    add({ id: 'S05', at: st, note: 'heart close-up, beats accelerate rapidly', draw(lt, d, t, blit) {
      reset(); chest(xh, 0.6); lungs(0.5);
      const p = pulse(lt);
      I.heart.scale.setScalar(1 + p * 0.22);
      I.heart.material.emissiveIntensity = 0.25 + p * 1.15;
      xmat.uniforms.uCol.value.copy(CYAN).lerp(RED, 0.25 + p * 0.25);
      const H0 = V3(0.025, 1.41, 0.07);
      cam.position.copy(lerpV(V3(0.26, 1.48, 0.62), V3(0.11, 1.43, 0.4), eio(lt / d)));
      cam.lookAt(H0);
      E.render(X.scene, cam, { ...XLOOK, bloom: 0.62, focus: cam.position.distanceTo(H0), aperture: 0.004 }); blit();
      pill('HEART RATE ↑', 540, 320, eob(seg(lt, 0.12, 0.36)), '#FF6B6B');
    } });
    cue(st, 'whoosh'); beats.forEach((b) => cue(st + b, 'heartbeat', { gain: 0.8 }));
  }

  // ── 5b · ADRENALINE SURGES THROUGH BLOODSTREAM (macro vessel) ───────────
  {
    add({ id: 'S06', at: adren, note: 'blood vessel macro: rapid adrenaline surge', draw(lt, d, t, blit) {
      const z = -lt * 2.4;
      VS.update(t * 1.45, z, 0, 0, 0.18);
      cam.position.set(Math.sin(lt * 2) * 0.08, 0.04, z);
      cam.lookAt(0.12, -0.04, z - 5);
      E.render(VS.scene, cam, VLOOK); blit();
      pill('ADRENALINE ↑', 540, 320, eob(seg(lt, 0.1, 0.35)), '#FFB84D');
    } });
    cue(adren, 'whoosh'); cue(adren, 'slide', { dur: cut(5) - adren, gain: 0.55 });
  }

  // ── 6 · NATURAL PAINKILLERS: ENDORPHINS FLOOD THE VESSEL ────────────────
  {
    const st = cut(5), endo = Wd('endorphins', 5) - st;
    add({ id: 'S07', at: st, note: 'blood vessel macro: crisp golden endorphins flood crimson vessel', draw(lt, d, t, blit) {
      const z = -5.5 - lt * 1.7;
      const gAmt = lerp(0.18, 0.85, eio(seg(lt, 0.2, endo + 0.4)));
      VS.update(t, z, 0, 0, gAmt);
      cam.position.set(Math.cos(lt * 1.2) * 0.1, Math.sin(lt * 1.1) * 0.06, z);
      cam.lookAt(0.08, -0.05, z - 5);
      E.render(VS.scene, cam, VLOOK); blit();
      pill('ENDORPHINS ✓', 540, 320, lt > endo - 0.5 ? eob(seg(lt, endo - 0.5, endo - 0.15)) : 0, '#FFD43B');
    } });
    cue(st, 'whoosh'); cue(st + endo - 0.2, 'bubbles', { dur: 1.8, gain: 0.55 });
  }

  // ── 7 · REACH FOR WATER? BIG MISTAKE ────────────────────────────────────
  {
    const st = cut(6), mist = Wd('mistake', 6) - st - 0.05;
    add({ id: 'S08', at: st, note: 'kitchen: hero holds translucent blue water glass in frame, warning on "mistake"', draw(lt, d, t, blit) {
      reset(); waterG.visible = true;
      const lift = eio(seg(lt, 0.05, Math.max(0.4, mist)));
      const shock = lt > mist ? 1 : 0;
      const shX = lerp(34, 52, lift), shY = -36, shZ = lerp(-8, -14, lift), elX = lerp(52, 68, lift);
      hero.pose({
        head: [lerp(2, -4, shock), lerp(-4, 0, lift), 0],
        shR: [shX, shY, shZ],
        elR: elX,
        lid: shock ? -0.4 : -0.1,
      });
      uprightProp(waterG, shX, elX, shZ);
      cam.position.copy(lerpV(V3(0.36, 1.54, 1.42), V3(0.22, 1.54, 1.1), eio(lt / d)));
      cam.lookAt(V3(0.1, 1.44, -0.56));
      kitchenRender(cam.position.distanceTo(V3(0.1, 1.44, -0.56))); blit();
      if (lt <= mist) pill('WATER?', 540, 1200, eob(seg(lt, 0.08, 0.3)), '#7CEEFF');
      else warning(540, 1180, eob(seg(lt, mist, mist + 0.22)) * 0.92);
    } });
    cue(st, 'whoosh'); cue(st + mist, 'slam', { gain: 0.75 });
  }

  // ── 8 · CAPSAICIN IS AN OIL: WATER SPREADS THE BURN ─────────────────────
  {
    const st = cut(7), spread = Wd('spreads', 7) - st;
    add({ id: 'S09', at: st, note: 'x-ray: intense red heat flares wider across chest as water spreads oil', draw(lt, d, t, blit) {
      reset();
      const sp = eio(seg(lt, spread - 0.4, d));
      const pulse = 0.5 + 0.5 * Math.sin(lt * 9);
      xmat.uniforms.uCol.value.copy(HOT).lerp(RED, 0.35 + sp * (0.4 + 0.25 * pulse));
      I.stomach.material.color.copy(STOMACH_HOT); I.stomach.material.emissive.copy(STOMACH_HOT); I.stomach.material.emissiveIntensity = 0.9 + sp * 0.9;
      I.heart.material.emissiveIntensity = 0.7 + pulse * 0.5;
      xh.pose({ head: [-5 * sp, Math.sin(lt * 2.2) * 7, 0], spine: [0, 0, Math.sin(lt * 10) * 1.1 * sp], lid: -0.35 });
      cam.position.copy(lerpV(V3(0.32, 1.5, 1.25), V3(0.45, 1.44, 1.78), eio(lt / d)));
      cam.lookAt(0, 1.38, 0);
      E.render(X.scene, cam, { ...XLOOK, bloom: 0.78, focus: cam.position.distanceTo(V3(0, 1.38, 0)) }); blit();
      pill('OIL + WATER = SPREADS', 540, 1220, lt > spread - 0.15 ? eob(seg(lt, spread - 0.15, spread + 0.2)) : 0, '#FF5E5E', 'rgba(12,14,20,0.84)', 50);
    } });
    cue(st, 'whoosh'); cue(st + spread - 0.2, 'alarm', { dur: cut(8) - st - spread + 0.1, gain: 0.5 });
  }

  // ── 9 · DRINK COLD MILK: CASEIN PROTEIN ─────────────────────────────────
  {
    const st = cut(8), cas = Wd('casein', 8) - st;
    add({ id: 'S10', at: st, note: 'kitchen orbit: hero lifts upright creamy 3D milk glass into center frame', draw(lt, d, t, blit) {
      reset(); milkG.visible = true;
      const lift = eio(seg(lt, 0.08, 1.35));
      const shX = lerp(34, 56, lift), shY = -36, shZ = lerp(-8, -14, lift), elX = lerp(50, 74, lift);
      hero.pose({
        head: [lerp(4, -5, lift), lerp(6, 0, lift), 0],
        shR: [shX, shY, shZ],
        elR: elX,
        lid: lerp(-0.1, 0.12, lift),
      });
      uprightProp(milkG, shX, elX, shZ);
      const a = lerp(0.36, 0.1, eio(lt / d));
      cam.position.set(0.1 + Math.sin(a) * 1.78, 1.52, -0.6 + Math.cos(a) * 1.78);
      cam.lookAt(0.1, 1.44, -0.6);
      kitchenRender(1.78); blit();
      pill('CASEIN PROTEIN', 540, 1220, lt > cas - 0.35 ? eob(seg(lt, cas - 0.35, cas)) : 0, '#FFFFFF');
    } });
    cue(st, 'whoosh'); cue(st + cas - 0.2, 'pop', { gain: 0.65 });
  }

  // ── 10 · X-RAY COOL-DOWN: RED HEAT WASHED BACK TO COOL CYAN ─────────────
  {
    const st = cut(9), wash = Wd('washes', 9) - st;
    add({ id: 'S11', at: st, note: 'x-ray cools from fiery red back to soothing cyan on "washes"', draw(lt, d, t, blit) {
      reset();
      const cool = eio(seg(lt, 0.35, wash + 0.55));
      xmat.uniforms.uCol.value.copy(HOT).lerp(CYAN, cool);
      I.stomach.material.color.copy(STOMACH_HOT).lerp(STOMACH_PINK, cool);
      I.stomach.material.emissive.copy(STOMACH_HOT).lerp(STOMACH_PINK, cool);
      I.stomach.material.emissiveIntensity = lerp(1.1, 0.2, cool);
      xh.pose({ head: [lerp(-4, 2, cool), lerp(-6, 4, cool), 0], lid: lerp(-0.2, 0.1, cool) });
      cam.position.copy(lerpV(V3(-0.35, 1.5, 1.6), V3(0.05, 1.48, 1.18), eio(lt / d)));
      cam.lookAt(0, 1.4, 0);
      E.render(X.scene, cam, { ...XLOOK, bloom: lerp(0.75, 0.45, cool), focus: cam.position.distanceTo(V3(0, 1.4, 0)) }); blit();
      pill('WASHED AWAY ✓', 540, 1220, lt > wash - 0.15 ? eob(seg(lt, wash - 0.15, wash + 0.2)) : 0, '#7CF29A');
    } });
    cue(st, 'whoosh'); cue(st + 0.4, 'slide', { dur: wash + 0.3, gain: 0.5 }); cue(st + wash, 'pop', { gain: 0.65 });
  }

  // ── 11 · OUTRO: sunlit kitchen, hero looks to camera holding milk glass ──
  {
    const st = cut(10), gls = Wd('glass', 10) - st;
    add({ id: 'S12', at: st, note: 'kitchen outro: hero holds upright milk glass in view and looks at camera', draw(lt, d, t, blit) {
      reset(); milkG.visible = true;
      const shX = 42, shY = -34, shZ = -10, elX = 62;
      hero.pose({
        head: [-2 + Math.sin(lt * 2.5) * 1.5, 0, 0],
        shR: [shX, shY, shZ],
        elR: elX,
        lid: 0.04,
        look: [0, 0],
      });
      uprightProp(milkG, shX, elX, shZ);
      chest(hero, 0.25);
      cam.position.copy(lerpV(V3(0.04, 1.56, 1.28), V3(0.08, 1.56, 0.96), eio(lt / d)));
      cam.lookAt(0.1, 1.48, -0.58);
      kitchenRender(cam.position.distanceTo(FACE)); blit();
      pill('KEEP MILK READY', 540, 1220, lt > gls - 0.1 ? eob(seg(lt, gls - 0.1, gls + 0.22)) : 0, '#FFD43B');
    } });
    cue(st, 'whoosh'); cue(st + gls, 'pop', { gain: 0.65 });
  }

  return { shots: S, cues: CUES };
}
