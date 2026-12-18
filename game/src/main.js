// Emberfall Duel — entry point: input (mouse + keyboard), screen flow,
// turning battle events into particles, floaters and synthesized sound.

import { draftChoices } from './cards.js';
import { newRun, startBattle, playCard, rivalTurn, beginPlayerTurn, RIVALS } from './state.js';
import {
  W, H, drawBattle, drawTitle, drawDraft, drawEnd,
  handCardRect, draftCardRect, endTurnRect, playRect, restartRect,
} from './render.js';
import { fx, burst, embers, floater, shake, flash, flyCard, updateFx } from './effects.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('table');
const ctx = canvas.getContext('2d');

let seed = (Date.now() % 2147483647) || 12345;
const rng = () => {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};

let run = newRun(rng);
const view = {
  hover: -1, hoverEnd: false, hoverPlay: false, hoverRestart: false, hoverDraft: -1,
  rivalHurt: 0, playerHurt: 0,
};
let busy = false; // true while the rival animates or a duel resolves

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  seed = 20261218;
  run = newRun(rng);
  setupShot(run, shot);
  view.hover = shot === 'cover' ? 0 : -1;
}

function startRun() {
  run = newRun(rng);
  startBattle(run);
  busy = false;
  sfx.turn();
}

function applyEvents(events) {
  for (const e of events) {
    switch (e.type) {
      case 'denied': sfx.denied(); shake(3); break;
      case 'hit':
        sfx.hit(e.amount >= 12 || e.sundered);
        burst(118, 104, e.sundered ? '#8fe3ff' : '#ffb347', e.amount >= 12 ? 44 : 26, 300);
        floater(118, 26, `-${e.amount}`, e.sundered ? '#8fe3ff' : '#ffd76a', e.amount >= 12 ? 48 : 38);
        if (e.sundered) floater(300, 190, 'SUNDERED! +2', '#8fe3ff', 28);
        if (e.combo >= 3) floater(640, 430, `COMBO ×${e.combo}!`, '#ffd76a', 40);
        if (e.blocked) floater(300, 222, `${e.blocked} guarded`, '#cbb6e8', 22);
        view.rivalHurt = 1;
        shake(e.amount >= 12 ? 9 : 5);
        break;
      case 'guard': sfx.guard(); floater(300, 560, `⛨ +${e.amount}`, '#8fe3ff', 30); break;
      case 'heal': if (e.amount) { sfx.heal(); floater(92, 540, `♥ +${e.amount}`, '#b6f09a', 30); } break;
      case 'burn': sfx.burn(); embers(118, 150, '#ff7a2f', 18); break;
      case 'weaken': floater(731, 150, `attack -${e.amount}`, '#b6f09a', 26); break;
      case 'energy': floater(300, 640, `+${e.amount} energy`, '#ffd76a', 24); break;
      case 'draw': sfx.draw(); break;
      case 'rivalHit':
        if (e.amount > 0) {
          sfx.hurt();
          burst(92, 622, '#ff6a4d', 30, 280);
          floater(92, 540, `-${e.amount}`, '#ff9a8a', 42);
          view.playerHurt = 1;
          shake(e.kind === 'heavy' ? 13 : 7);
          flash('#ff3b1f', e.kind === 'heavy' ? 0.4 : 0.22);
        } else {
          sfx.guard();
          floater(92, 540, 'GUARDED!', '#8fe3ff', 30);
        }
        break;
      case 'rivalGuard': sfx.guard(); floater(118, 26, `⛨ +${e.amount}`, '#8fe3ff', 28); break;
      case 'charge': sfx.charge(); embers(118, 160, '#ff5252', 22); break;
      case 'burnTick':
        sfx.burn();
        if (e.who === 'rival') { floater(118, 26, `🔥 -${e.amount}`, '#ffb347', 30); view.rivalHurt = 0.7; }
        else { floater(92, 540, `🔥 -${e.amount}`, '#ffb347', 30); view.playerHurt = 0.7; }
        break;
      case 'duelWon': {
        sfx.win();
        burst(640, 320, '#ffd76a', 70, 380);
        burst(360, 400, '#ff7a2f', 40, 300);
        burst(920, 400, '#2fb7d8', 40, 300);
        floater(640, 250, `+${e.bonus} SCORE`, '#ffd76a', 44);
        busy = true;
        setTimeout(() => {
          busy = false;
          if (run.rivalIndex >= RIVALS.length - 1) {
            run.screen = 'victory';
          } else {
            run.draft = draftChoices(rng);
            run.screen = 'draft';
            sfx.draft();
          }
        }, 1300);
        break;
      }
      case 'runLost':
        sfx.lose();
        flash('#40060a', 0.55);
        busy = true;
        setTimeout(() => { busy = false; run.screen = 'defeat'; }, 1200);
        break;
    }
  }
}

function tryPlay(index) {
  if (busy || run.screen !== 'battle' || !run.battle || run.battle.phase !== 'player') return;
  const card = run.battle.hand[index];
  if (!card) return;
  const r = handCardRect(index, run.battle.hand.length);
  const events = playCard(run, index);
  if (events.some((e) => e.type === 'played')) {
    sfx.cardSnap();
    const n = run.battle.played.length;
    flyCard(card, r.x, r.y - 40, W / 2 - n * 62 + (n - 1) * 124 - 58, 212);
    view.hover = -1;
  }
  applyEvents(events);
}

function endTurn() {
  if (busy || run.screen !== 'battle' || !run.battle || run.battle.phase !== 'player') return;
  busy = true;
  view.hover = -1;
  sfx.turn();
  const events = rivalTurn(run);
  setTimeout(() => {
    applyEvents(events);
    setTimeout(() => {
      if (run.battle && run.battle.phase !== 'over') {
        beginPlayerTurn(run);
        sfx.draw();
      }
      busy = false;
    }, 850);
  }, 420);
}

function pickDraft(index) {
  if (run.screen !== 'draft' || !run.draft[index]) return;
  run.deckIds.push(run.draft[index].id);
  run.draft = null;
  run.rivalIndex++;
  run.playerHp = Math.min(run.playerMaxHp, run.playerHp + 8);
  sfx.draft();
  startBattle(run);
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

canvas.addEventListener('mousemove', (event) => {
  const p = canvasPos(event);
  view.hover = -1;
  view.hoverEnd = inside(p, endTurnRect);
  view.hoverPlay = inside(p, playRect);
  view.hoverRestart = inside(p, restartRect);
  view.hoverDraft = -1;
  if (run.screen === 'battle' && run.battle) {
    for (let i = run.battle.hand.length - 1; i >= 0; i--) {
      const r = handCardRect(i, run.battle.hand.length);
      if (inside(p, { x: r.x, y: r.y, w: r.w, h: r.h })) { view.hover = i; break; }
    }
  }
  if (run.screen === 'draft' && run.draft) {
    run.draft.forEach((_, i) => { if (inside(p, draftCardRect(i))) view.hoverDraft = i; });
  }
});

canvas.addEventListener('click', (event) => {
  const p = canvasPos(event);
  if (run.screen === 'title' && inside(p, playRect)) startRun();
  else if ((run.screen === 'victory' || run.screen === 'defeat') && inside(p, restartRect)) startRun();
  else if (run.screen === 'draft' && view.hoverDraft >= 0) pickDraft(view.hoverDraft);
  else if (run.screen === 'battle') {
    if (inside(p, endTurnRect)) endTurn();
    else if (view.hover >= 0) tryPlay(view.hover);
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { setMuted(!isMuted()); return; }
  if (run.screen === 'title' && (key === 'enter' || key === ' ')) { event.preventDefault(); startRun(); return; }
  if ((run.screen === 'victory' || run.screen === 'defeat') && (key === 'enter' || key === ' ')) { event.preventDefault(); startRun(); return; }
  if (run.screen === 'draft' && ['1', '2', '3'].includes(key)) { pickDraft(Number(key) - 1); return; }
  if (run.screen !== 'battle') return;
  if (key === ' ' || key === 'enter') { event.preventDefault(); endTurn(); }
  else if (/^[1-7]$/.test(key)) tryPlay(Number(key) - 1);
  else if (key === 'arrowleft' || key === 'arrowright') {
    const n = run.battle ? run.battle.hand.length : 0;
    if (n) view.hover = ((view.hover + (key === 'arrowright' ? 1 : -1)) % n + n) % n;
  }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateFx(dt);
  view.rivalHurt = Math.max(0, view.rivalHurt - dt * 2.2);
  view.playerHurt = Math.max(0, view.playerHurt - dt * 2.2);
  const t = now / 1000;
  ctx.save();
  if (fx.shake > 0) {
    ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);
  }
  if (run.screen === 'title') drawTitle(ctx, run, view, t);
  else if (run.screen === 'draft') drawDraft(ctx, run, view, t);
  else if (run.screen === 'victory') drawEnd(ctx, run, view, t, true);
  else if (run.screen === 'defeat') drawEnd(ctx, run, view, t, false);
  else drawBattle(ctx, run, view, t);
  ctx.restore();
  if (fx.flash > 0) {
    ctx.globalAlpha = fx.flash;
    ctx.fillStyle = fx.flashColor;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for play-testing in the console.
window.emberfall = { get run() { return run; }, startRun, tryPlay, endTurn };
