// WHAT HAPPENS IF YOU STOP SLEEPING FOR 48 HOURS? — Inside Out 2D shot list (QA-polished).
// A shot: { id, at, cam: [cx, cy], zoom, note, draw(lt, d, t) } · lt = time in shot, d = shot length, t = film time.
import { ctx, C, W, H, TAU, clamp, lerp, seg, eo, eio, eob, rnd, rr, circle, line, fillAll, bigText } from './core/lib.js';
import { L, Wd } from './core/timing.js';
import * as K from './core/kit.js';

export function buildShots() {
  const S = [], CUES = [];
  const add = (o) => (S.push(o), o);
  const cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08);

  // ── 1 · HOOK: late-night room, checking 3:42 AM phone, 48 HOURS pop ─────
  {
    const st = cut(0), forty = Wd('forty', 0) - st, hrs = Wd('hours', 0) - st;
    const phonePose = { e: [218, -30], h: [148, -195] };
    add({ id: 'S01', at: st, cam: [540, 820], zoom: 0.07, note: 'night room, hero holding 3:42 AM phone, 48 HOURS pill on "forty"',
      draw(lt) {
        K.room(true);
        const raise = eio(seg(lt, 0.05, 0.55));
        const shocked = lt > forty;
        const shake = shocked ? Math.sin(lt * 65) * 5 * Math.max(0, 1 - (lt - forty) * 2.2) : 0;
        K.man({
          x: 540 + shake, y: 1200, s: 1.52,
          arm: K.armPose(K.ARM.down, phonePose, raise),
          holding: (x, y) => K.phone(x + 12, y - 34, 1.05, lt > hrs ? '4:00' : '3:42'),
          eyes: shocked ? 'wide' : 'n',
          tired: shocked ? 0.25 : 0.45,
          mouth: shocked ? 'o' : 'flat',
          brow: shocked ? 1 : 0.15,
        });
        // Keep shock lines cleanly below the top pill (radius 250 from head center ~670 -> top at 350)
        K.shockLines(540, 670, 240, shocked ? clamp((lt - forty) * 5) : 0);
        K.pill('48 HOURS', 540, 185, 56, C.red, C.white, lt > forty ? eob(seg(lt, forty, forty + 0.28)) : 0);
      } });
    cue(st + 0.35, 'pop', { gain: 0.5 }); cue(st + forty, 'boing', { gain: 0.65 });
  }

  // ── 2 · X-RAY BRAIN: adenosine builds up inside skull ───────────────────
  {
    const st = cut(1), adeno = Wd('adenosine', 1) - st, builds = Wd('builds', 1) - st;
    add({ id: 'S02', at: st, cam: [540, 760], zoom: 0.1, note: 'x-ray skull + pink brain filling with yellow adenosine dots',
      draw(lt, d, t) {
        K.xray(t);
        K.skullXray(540, 745, 1.28, 0);
        const count = Math.floor(lerp(2, 26, eio(seg(lt, adeno - 0.2, d - 0.25))));
        for (let i = 0; i < count; i++) {
          const ang = rnd(i + 11) * TAU, rad = 22 + rnd(i + 29) * 124;
          const px = 540 + Math.cos(ang) * rad * 1.12;
          const py = 678 + Math.sin(ang) * rad * 0.76 + Math.sin(t * 3 + i) * 5;
          const pop = eob(seg(lt, adeno - 0.1 + i * 0.09, adeno + 0.15 + i * 0.09));
          if (pop <= 0) continue;
          circle(px, py, (11 + rnd(i + 5) * 8) * clamp(pop, 0, 1.25), C.yellow);
        }
        // High-contrast cyan pointer + yellow pill on dark x-ray background
        const tagSc = lt > adeno ? eob(seg(lt, adeno, adeno + 0.28)) : 0;
        if (tagSc > 0) {
          ctx.save(); ctx.globalAlpha = clamp(tagSc);
          line([[540, 290], [540, 505]], C.yellow, 8);
          circle(540, 505, 11, C.yellow);
          ctx.restore();
          K.pill('ADENOSINE', 540, 245, 50, C.yellow, C.ink, tagSc);
        }
        if (lt > builds) {
          K.pill('SLEEP PRESSURE ↑', 540, 1125, 44, C.yellow, C.ink, eob(seg(lt, builds, builds + 0.25)));
        }
      } });
    cue(st, 'whoosh'); cue(st + adeno, 'pop', { gain: 0.7 }); cue(st + builds, 'bubbles', { dur: 1.5, gain: 0.65 });
  }

  // ── 3 · HEAVY EYELIDS & SLOW REACTIONS ──────────────────────────────────
  {
    const st = cut(2), heavy = Wd('heavy', 2) - st, slow = Wd('slowing', 2) - st;
    add({ id: 'S03', at: st, cam: [540, 720], zoom: 0.07, note: 'hero close-up, eyelids droop heavily, reaction bar drops',
      draw(lt) {
        K.room(true);
        const droop = lerp(0.25, 0.92, eio(seg(lt, 0.1, heavy + 0.55)));
        const headDrop = droop * 20;
        K.man({
          x: 540, y: 1210 + headDrop, s: 1.72,
          eyes: 'n', tired: droop, mouth: 'flat', frown: droop > 0.55 ? 1 : 0,
        });
        const barPop = eob(seg(lt, slow - 0.15, slow + 0.15));
        if (barPop > 0) {
          const ratio = lerp(0.92, 0.2, eio(seg(lt, slow, slow + 1.1)));
          const barCol = ratio < 0.45 ? C.red : C.yellow;
          ctx.save(); ctx.translate(540, 995); ctx.scale(barPop, barPop); ctx.translate(-540, -995);
          K.pill('REACTION SPEED', 540, 935, 38, C.ink, C.white, 1);
          K.meterBar(540, 1015, 680, 52, ratio, barCol, C.white, C.ink);
          ctx.restore();
        }
      } });
    cue(st, 'whoosh'); cue(st + slow, 'slide', { dur: 1.0, gain: 0.6 });
  }

  // ── 4 · HOUR 24: stopwatch + 0.10% BAC comparison ───────────────────────
  {
    const st = cut(3), reacts = Wd('reacts', 3) - st, drunk = Wd('drunk', 3) - st;
    add({ id: 'S04', at: st, cam: [540, 740], zoom: 0.06, note: '24h stopwatch sweeps, 0.10% BAC bar crosses 0.08% limit on "drunk"',
      draw(lt) {
        fillAll(C.bg);
        const shift = eio(seg(lt, reacts - 0.2, reacts + 0.25));
        K.pill('24 HOURS AWAKE', 540, 225, 48, C.ink, C.yellow, eob(seg(lt, 0.05, 0.32)));
        K.stopwatch(540, lerp(670, 490, shift), lerp(0.86, 0.56, shift), eio(seg(lt, 0.05, reacts + 0.2)) * TAU * 2);

        if (lt > reacts - 0.1) {
          const cardP = eob(seg(lt, reacts - 0.1, reacts + 0.25));
          const bacFill = lerp(0.15, 0.88, eio(seg(lt, reacts, drunk + 0.15)));
          ctx.save(); ctx.translate(540, 985); ctx.scale(cardP, cardP); ctx.translate(-540, -985);
          rr(150, 835, 780, 300, 34); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = C.ink; ctx.stroke();
          ctx.fillStyle = C.ink; ctx.font = '900 44px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('IMPAIRMENT ≈ 0.10% BAC', 540, 898);
          K.meterBar(540, 985, 640, 56, bacFill, bacFill > 0.7 ? C.red : C.yellow, C.bg, C.ink);
          const limX = 540 - 320 + 640 * 0.7;
          line([[limX, 945], [limX, 1030]], C.ink, 8);
          ctx.fillStyle = C.red; ctx.font = '900 30px Inter'; ctx.fillText('0.08% LEGAL LIMIT', limX - 30, 1072);
          ctx.restore();
        }
        if (lt > drunk - 0.05) {
          K.pill('0.10% BAC — OVER LIMIT!', 540, 745, 42, C.red, C.white, eob(seg(lt, drunk - 0.05, drunk + 0.18)));
        }
      } });
    cue(st, 'whoosh'); cue(st + 0.45, 'tock'); cue(st + 0.9, 'tock'); cue(st + drunk, 'slam', { gain: 0.75 });
  }

  // ── 5 · MYTH BUSTED: coffee cup drops, red X slams on "myth" ────────────
  {
    const st = cut(4), slam = Wd('myth', 4) - st - 0.05;
    add({ id: 'S05', at: st, cam: [540, 790], zoom: 0.06, note: 'coffee cup drops, big red X slams on "myth"',
      draw(lt, d, t) {
        fillAll(C.bg);
        const shake = lt > slam ? Math.sin(lt * 90) * 18 * Math.max(0, 1 - (lt - slam) * 4) : 0;
        ctx.save(); ctx.translate(shake, 0);
        const drop = eob(seg(lt, 0, 0.42));
        K.coffeeCup(540, lerp(-360, 790, drop), 1.15, lerp(-0.22, -0.04, drop), t);
        if (lt > slam) {
          const p = seg(lt, slam, slam + 0.2);
          K.redX(540, 790, lerp(1.9, 1.0, eo(p)), clamp(p * 3));
        }
        ctx.restore();
      } });
    cue(st, 'whoosh'); cue(st + 0.38, 'thud'); cue(st + slam + 0.08, 'slam');
  }

  // ── 6 · MECHANISM: caffeine plugs receptors while sleep debt piles up ───
  {
    const st = cut(5), hides = Wd('hides', 5) - st, debt = Wd('debt', 5) - st, piling = Wd('piling', 5) - st;
    add({ id: 'S06', at: st, cam: [540, 780], zoom: 0.07, note: 'caffeine plugs receptors on "hides", adenosine piles above on "piling"',
      draw(lt) {
        fillAll(C.bg);
        K.pill('BRAIN RECEPTORS', 540, 255, 48, C.ink, C.white, eob(seg(lt, 0.05, 0.32)));
        const xs = [260, 540, 820];
        const plugP = eob(seg(lt, hides - 0.15, hides + 0.35));
        rr(80, 1030, 920, 150, 48); ctx.fillStyle = C.pinkLight; ctx.fill();
        ctx.lineWidth = 10; ctx.strokeStyle = C.pinkDark; ctx.stroke();
        for (const rx of xs) {
          K.receptor(rx, 975, 1.05, clamp(plugP, 0, 1.15));
          if (lt > hides + 0.2 && lt < hides + 0.48) K.burst(rx, 925, 0.7, 1 - (lt - hides - 0.2) / 0.28);
        }
        for (let i = 0; i < 21; i++) {
          const t0 = debt - 0.15 + i * 0.065;
          const p = seg(lt, t0, t0 + 0.42);
          if (p <= 0) continue;
          const col = i % 7, row = Math.floor(i / 7);
          const tx = 185 + col * 118 + (row % 2) * 24 + (rnd(i) - 0.5) * 18;
          const ty = 805 - row * 82 + (rnd(i + 9) - 0.5) * 12;
          const cy = lerp(330, ty, eob(p));
          circle(tx, cy, 34, C.yellow);
          ctx.beginPath(); ctx.arc(tx, cy, 34, 0, TAU); ctx.lineWidth = 7; ctx.strokeStyle = C.ink; ctx.stroke();
          ctx.fillStyle = C.ink; ctx.font = '900 22px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('AD', tx, cy + 2);
        }
        if (lt > piling - 0.1) {
          K.pill('SLEEP DEBT PILING UP', 540, 415, 46, C.red, C.white, eob(seg(lt, piling - 0.1, piling + 0.2)));
        }
      } });
    cue(st, 'whoosh'); cue(st + hides, 'pop', { gain: 0.75 });
    for (let i = 0; i < 6; i++) cue(st + debt + i * 0.18, 'plop', { gain: 0.42 });
  }

  // ── 7 · HOUR 36: immune shield cracks and drops ─────────────────────────
  {
    const st = cut(6), immune = Wd('immune', 6) - st, drop = Wd('dropping', 6) - st;
    add({ id: 'S07', at: st, cam: [540, 760], zoom: 0.08, note: '36 HOURS x-ray view, immune shield cracks and meter drops',
      draw(lt, d, t) {
        K.xray(t);
        K.pill('36 HOURS AWAKE', 540, 260, 50, C.ink, C.cyan, eob(seg(lt, 0.05, 0.3)));
        const crack = eio(seg(lt, drop - 0.35, drop + 0.45));
        const shake = lt > drop - 0.3 && lt < drop + 0.5 ? Math.sin(lt * 75) * 10 : 0;
        const sc = eob(seg(lt, 0.12, 0.45));
        if (crack > 0.35) {
          const pr = Math.sin(lt * 8) * 0.5 + 0.5;
          ctx.beginPath(); ctx.arc(540, 670, 235 + pr * 28, 0, TAU);
          ctx.strokeStyle = C.red; ctx.globalAlpha = 0.35 + 0.4 * pr; ctx.lineWidth = 14; ctx.stroke(); ctx.globalAlpha = 1;
        }
        K.shield(540 + shake, 670, 1.1 * sc, crack);
        const ratio = lerp(0.92, 0.28, crack);
        K.pill('IMMUNE DEFENSES', 540, 1005, 40, C.ink, C.white, lt > immune - 0.15 ? eob(seg(lt, immune - 0.15, immune + 0.15)) : 0);
        if (lt > immune - 0.1) {
          K.meterBar(540, 1085, 660, 52, ratio, crack > 0.5 ? C.red : C.cyan, C.xnavy, C.cyan);
        }
      } });
    cue(st, 'whoosh'); cue(st + immune, 'pop', { gain: 0.6 }); cue(st + drop - 0.25, 'alarm', { dur: 1.2, gain: 0.55 });
  }

  // ── 8 · HOUR 48: brain forces microsleeps (power switch OFF) ────────────
  {
    const st = cut(7), forces = Wd('forces', 7) - st, micro = Wd('microsleeps', 7) - st;
    add({ id: 'S08', at: st, cam: [540, 760], zoom: 0.08, note: '48 HOURS x-ray skull, power switch flips OFF on "microsleeps"',
      draw(lt, d, t) {
        K.xray(t);
        K.pill('48 HOURS AWAKE', 540, 235, 52, C.red, C.white, eob(seg(lt, 0.05, 0.3)));
        const off = eio(seg(lt, forces, micro + 0.15));
        // Clean vertical spacing: skull bottom ~960, powerSwitch at 1095
        K.skullXray(540, 625, 1.08, off);
        K.powerSwitch(540, 1095, 0.96, off);
        if (off > 0.65) {
          const pr = Math.sin(lt * 9) * 0.5 + 0.5;
          ctx.beginPath(); ctx.arc(540, 585, 215 + pr * 20, 0, TAU);
          ctx.strokeStyle = C.red; ctx.globalAlpha = 0.45 + 0.4 * pr; ctx.lineWidth = 14; ctx.stroke(); ctx.globalAlpha = 1;
          K.pill('OFFLINE', 540, 585, 50, C.red, C.white, eob(seg(lt, micro - 0.05, micro + 0.2)));
        }
      } });
    cue(st, 'whoosh'); cue(st + micro, 'slam', { gain: 0.7 });
  }

  // ── 9 · MICROSLEEP: shutting off while eyes stay wide open ──────────────
  {
    const st = cut(8), offW = Wd('off', 8) - st, eyesW = Wd('eyes', 8) - st;
    add({ id: 'S09', at: st, cam: [540, 760], zoom: 0.08, note: 'x-ray hero with wide-open eyes while brain status blinks OFF',
      draw(lt, d, t) {
        K.xray(t);
        // Full x-ray body (xray: true, no stomach), head stays normal per STYLE.md
        K.man({
          x: 540, y: 1290, s: 1.85, xray: true, showStomach: false,
          eyes: 'wide', tired: 0.2, mouth: 'flat', brow: lt > eyesW ? 0.8 : 0.2,
        });
        const blinkOff = lt > offW && Math.sin((lt - offW) * 8) > -0.35;
        // High top pill so shock strokes never cross it
        K.pill(blinkOff ? 'BRAIN: OFFLINE' : 'BRAIN: PAUSED', 540, 210, 50, C.red, C.white, eob(seg(lt, 0.08, 0.34)));
        if (lt > offW && lt < eyesW - 0.2) {
          const pulse = Math.sin(seg(lt, offW, eyesW - 0.2) * Math.PI);
          ctx.fillStyle = '#000000'; ctx.globalAlpha = 0.5 * pulse; ctx.fillRect(-300, -300, W + 600, H + 600); ctx.globalAlpha = 1;
        }
        if (lt > eyesW) {
          // Draw crisp cyan shock strokes cleanly beside the head (never crossing top pill)
          ctx.save(); ctx.globalAlpha = clamp((lt - eyesW) * 5);
          for (const an of [-2.55, -0.59, -2.95, -0.19]) {
            line([[540 + Math.cos(an) * 255, 640 + Math.sin(an) * 255], [540 + Math.cos(an) * 320, 640 + Math.sin(an) * 320]], C.cyan, 14);
          }
          ctx.restore();
        }
      } });
    cue(st, 'whoosh'); cue(st + offW, 'tock', { gain: 0.7 }); cue(st + eyesW, 'pop', { gain: 0.65 });
  }

  // ── 10 · DANGER TWIST: behind the wheel blackout ────────────────────────
  {
    const st = cut(9), wheel = Wd('wheel', 9) - st, blacked = Wd('blacked', 9) - st;
    add({ id: 'S10', at: st, cam: [540, 820], zoom: 0.08, note: 'night road + steering wheel swerves, blackout + red warning on "blacked"',
      draw(lt, d, t) {
        fillAll('#091322');
        // subtle flat stars in night sky
        for (let i = 0; i < 16; i++) circle(80 + rnd(i + 3) * 920, 140 + rnd(i + 17) * 330, 3 + rnd(i) * 3, C.white);
        // flat distant dark hill line at horizon
        ctx.fillStyle = '#132238'; ctx.fillRect(-300, 490, W + 600, 90);
        // flat ground beside road
        ctx.fillStyle = '#0E1A2B'; ctx.fillRect(-300, 540, W + 600, H);
        // flat grey night highway trapezoid with crisp white shoulder lines
        const swerve = eio(seg(lt, wheel, d - 0.15)) * 195;
        ctx.fillStyle = '#25354C';
        ctx.beginPath(); ctx.moveTo(410 + swerve * 0.4, 540); ctx.lineTo(670 + swerve * 0.4, 540);
        ctx.lineTo(1260 + swerve, 1650); ctx.lineTo(-180 + swerve, 1650); ctx.closePath(); ctx.fill();
        ctx.save(); ctx.globalAlpha = 0.65;
        line([[410 + swerve * 0.4, 540], [-180 + swerve, 1650]], C.white, 10);
        line([[670 + swerve * 0.4, 540], [1260 + swerve, 1650]], C.white, 10);
        ctx.restore();
        // scrolling yellow center dashes
        for (let i = 0; i < 6; i++) {
          const ph = ((t * 1.9 + i / 6) % 1);
          const ry = lerp(560, 1480, ph * ph);
          const rw = lerp(12, 34, ph), rh = lerp(28, 120, ph);
          const rx = lerp(540 + swerve * 0.4, 540 + swerve, ph);
          rr(rx - rw / 2, ry, rw, rh, 6); ctx.fillStyle = C.yellow; ctx.fill();
        }
        // high-contrast steering wheel in lower-middle frame (above caption zone)
        const wRot = Math.sin(seg(lt, wheel, d) * 2.2) * 0.52;
        K.steeringWheel(540, 955, 0.96, wRot);
        // blackout overlay + pulsing red warning on "blacked"
        if (lt > blacked - 0.12) {
          const bp = clamp((lt - (blacked - 0.12)) * 4);
          ctx.fillStyle = '#000000'; ctx.globalAlpha = 0.65 * bp; ctx.fillRect(-300, -300, W + 600, H + 600); ctx.globalAlpha = 1;
          const pr = Math.sin(lt * 10) * 0.5 + 0.5;
          K.warning(540, 480, eob(seg(lt, blacked - 0.12, blacked + 0.18)) * (1 + pr * 0.06));
        }
      } });
    cue(st, 'whoosh'); cue(st + wheel, 'alarm', { dur: cut(10) - st - wheel, gain: 0.65 }); cue(st + blacked, 'slam', { gain: 0.7 });
  }

  // ── 11 · OUTRO: sunlit room, hero smiles & wags finger at camera ────────
  {
    const st = cut(10), bed = Wd('bed', 10) - st;
    add({ id: 'S11', at: st, cam: [540, 760], zoom: 0.06, note: 'bright morning room, hero wags finger and grins on "bed"',
      draw(lt) {
        K.room(false);
        const p = eio(seg(lt, 0, 0.45));
        K.man({
          x: 540, y: 1290, s: 1.92,
          arm: K.armPose(K.ARM.down, K.ARM.point, p),
          finger: lt > 0.3 ? Math.sin(lt * 11) * 0.35 : 0,
          mouth: lt > bed ? 'grin' : 'smirk',
          brow: 0.3, smirk: true,
        });
        K.pill('GET SOME SLEEP', 540, 185, 50, C.ink, C.yellow, lt > bed - 0.1 ? eob(seg(lt, bed - 0.1, bed + 0.22)) : 0);
      } });
    cue(st, 'whoosh'); cue(st + bed, 'pop', { gain: 0.65 });
  }

  return { shots: S, cues: CUES };
}
