// Emberfall Duel — all canvas painting: the hall, the table, portraits,
// cards (front and back), intent bubble, combo meter and every screen.

import { SUITS, cardById } from './cards.js';
import { RIVALS, intentText } from './state.js';
import { fx, drawFx } from './effects.js';

export const W = 1280;
export const H = 720;

export const endTurnRect = { x: 1072, y: 548, w: 178, h: 64 };
export const playRect = { x: 490, y: 520, w: 300, h: 72 };
export const restartRect = { x: 490, y: 548, w: 300, h: 68 };

export function handCardRect(index, count) {
  const w = 152, h = 214;
  const spread = Math.min(118, 760 / Math.max(1, count));
  const total = spread * (count - 1);
  const x = W / 2 - total / 2 - w / 2 + index * spread;
  const lift = Math.abs(index - (count - 1) / 2) * 7;
  return { x, y: 492 + lift, w, h, angle: (index - (count - 1) / 2) * 0.045 };
}

export function draftCardRect(index) {
  return { x: 272 + index * 256, y: 238, w: 212, h: 298, angle: 0 };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxWidth, lineHeight, size, color) {
  ctx.font = `600 ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
  return lines.length;
}

// Suit glyphs drawn as shapes — colour AND silhouette tell the suits apart.
export function drawGlyph(ctx, glyph, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  if (glyph === 'flame') {
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.75, -s * 0.25, s * 0.62, s * 0.55, 0, s);
    ctx.bezierCurveTo(-s * 0.62, s * 0.55, -s * 0.75, -s * 0.25, 0, -s);
  } else if (glyph === 'drop') {
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.7, s * 0.05, s * 0.62, s * 0.85, 0, s * 0.9);
    ctx.bezierCurveTo(-s * 0.62, s * 0.85, -s * 0.7, s * 0.05, 0, -s);
  } else if (glyph === 'leaf') {
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.95, -s * 0.35, s * 0.7, s * 0.75, 0, s);
    ctx.bezierCurveTo(-s * 0.7, s * 0.75, -s * 0.95, -s * 0.35, 0, -s);
  } else {
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? s : s * 0.45;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}

export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const suit = SUITS[card.suit];
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (opts.angle) ctx.rotate(opts.angle);
  if (opts.scale) ctx.scale(opts.scale, opts.scale);
  ctx.translate(-w / 2, -h / 2);

  ctx.shadowColor = opts.glow ? suit.glow : 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = opts.glow ? 26 : 12;
  ctx.shadowOffsetY = 6;
  const body = ctx.createLinearGradient(0, 0, 0, h);
  body.addColorStop(0, '#fff8ea');
  body.addColorStop(0.55, '#f3e3c2');
  body.addColorStop(1, '#e2c491');
  rr(ctx, 0, 0, w, h, 14);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.glow ? 4 : 2.5;
  ctx.strokeStyle = suit.deep;
  ctx.stroke();

  // Suit banner with the big glyph.
  const banner = ctx.createLinearGradient(0, 0, w, h * 0.46);
  banner.addColorStop(0, suit.color);
  banner.addColorStop(1, suit.deep);
  rr(ctx, 5, 5, w - 10, h * 0.44, 10);
  ctx.fillStyle = banner;
  ctx.fill();
  drawGlyph(ctx, suit.glyph, w / 2, h * 0.245, h * 0.145, 'rgba(255,252,240,0.95)');
  drawGlyph(ctx, suit.glyph, w / 2, h * 0.245, h * 0.075, suit.deep);

  // Cost orb, top-left, impossible to miss.
  ctx.beginPath();
  ctx.arc(24, 24, 19, 0, Math.PI * 2);
  ctx.fillStyle = '#241335';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffd76a';
  ctx.stroke();
  text(ctx, String(card.cost), 24, 25, 24, '#ffd76a', 'center', 900);
  text(ctx, 'cost', 24, 47, 10, '#ffe9b0', 'center', 700);

  if (card.rare) {
    ctx.save();
    ctx.translate(w - 24, 24);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(-9, -9, 18, 18);
    ctx.strokeStyle = '#8a5a12';
    ctx.lineWidth = 2;
    ctx.strokeRect(-9, -9, 18, 18);
    ctx.restore();
  }

  text(ctx, card.name, w / 2, h * 0.525, Math.min(21, w * 0.135), '#2c1a0e', 'center', 900);
  text(ctx, suit.name.toUpperCase(), w / 2, h * 0.525 + h * 0.095, 12, suit.deep, 'center', 900);
  wrap(ctx, card.text, w / 2, h * 0.685, w - 20, 16, w < 130 ? 13 : 15, '#4a3418');

  // Attack / guard footer pills: big numerals, readable at thumbnail size.
  if (card.dmg) {
    rr(ctx, 8, h - 38, 62, 30, 15);
    ctx.fillStyle = '#a51f1f';
    ctx.fill();
    text(ctx, `${card.dmg} DMG`, 39, h - 22, 17, '#fff6e0', 'center', 900);
  }
  if (card.guard) {
    rr(ctx, w - 70, h - 38, 62, 30, 15);
    ctx.fillStyle = '#1d5c8a';
    ctx.fill();
    text(ctx, `${card.guard} GRD`, w - 39, h - 22, 17, '#fff6e0', 'center', 900);
  }
  if (opts.keyLabel) {
    rr(ctx, w / 2 - 15, -13, 30, 26, 7);
    ctx.fillStyle = '#241335';
    ctx.fill();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, opts.keyLabel, w / 2, 1, 16, '#ffd76a', 'center', 900);
  }
  if (opts.dim) {
    rr(ctx, 0, 0, w, h, 14);
    ctx.fillStyle = 'rgba(24,14,34,0.55)';
    ctx.fill();
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h, angle = 0, hue = '#7a2a8a') {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  rr(ctx, 0, 0, w, h, 12);
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, hue);
  g.addColorStop(1, '#241335');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffd76a';
  ctx.stroke();
  rr(ctx, 8, 8, w - 16, h - 16, 9);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255,215,106,0.55)';
  ctx.stroke();
  drawGlyph(ctx, 'flame', w / 2, h / 2, h * 0.2, '#ffd76a');
  ctx.restore();
}

function drawHall(ctx, t) {
  const bg = ctx.createRadialGradient(W / 2, 330, 120, W / 2, 360, 860);
  bg.addColorStop(0, '#3d2057');
  bg.addColorStop(0.55, '#241335');
  bg.addColorStop(1, '#120b18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // Drifting motes of ash and spark.
  for (let i = 0; i < 46; i++) {
    const x = (i * 173 + Math.sin(t * 0.4 + i) * 26) % W;
    const y = (i * 97 + t * (9 + (i % 5) * 3)) % H;
    ctx.globalAlpha = 0.16 + 0.14 * Math.sin(t * 1.7 + i * 2.1);
    ctx.fillStyle = i % 3 === 0 ? '#ffb347' : '#c9a7ff';
    ctx.beginPath();
    ctx.arc(x, H - y, 1.8 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTable(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(W / 2, 392, 612, 300, 0, 0, Math.PI * 2);
  const felt = ctx.createRadialGradient(W / 2, 370, 80, W / 2, 392, 620);
  felt.addColorStop(0, '#1e6b52');
  felt.addColorStop(0.7, '#144a3a');
  felt.addColorStop(1, '#0b2e24');
  ctx.fillStyle = felt;
  ctx.fill();
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#5a3a1a';
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#c9973f';
  ctx.beginPath();
  ctx.ellipse(W / 2, 392, 596, 285, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(W / 2, 392, 250, 118, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,215,106,0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawGlyph(ctx, 'flame', W / 2, 392, 44, 'rgba(255,180,90,0.16)');
  ctx.restore();
}

// A hooded duellist portrait, tinted per rival; the player wears teal and gold.
function drawPortrait(ctx, x, y, r, hue, suit, t, hurtFlash = 0) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(x, y - r * 0.4, r * 0.2, x, y, r);
  g.addColorStop(0, '#3a2450');
  g.addColorStop(1, '#180d26');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  // Hood and shoulders.
  ctx.fillStyle = hue;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.95, y + r);
  ctx.quadraticCurveTo(x - r * 0.8, y - r * 0.55, x, y - r * 0.92);
  ctx.quadraticCurveTo(x + r * 0.8, y - r * 0.55, x + r * 0.95, y + r);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.95, y + r);
  ctx.quadraticCurveTo(x, y + r * 0.25, x + r * 0.95, y + r);
  ctx.closePath();
  ctx.fill();
  // Face in shadow, eyes lit by the suit.
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.18, r * 0.42, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(30,14,40,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.52, r * 0.46, r * 0.3, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  const blink = Math.sin(t * 0.9 + x) > 0.985 ? 0.15 : 1;
  ctx.fillStyle = '#241335';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + side * r * 0.17, y - r * 0.2, r * 0.055, r * 0.075 * blink, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#8a5a3a';
  ctx.lineWidth = Math.max(2, r * 0.045);
  ctx.beginPath();
  ctx.arc(x, y + r * 0.08, r * 0.16, 0.25, Math.PI - 0.25);
  ctx.stroke();
  drawGlyph(ctx, SUITS[suit].glyph, x, y + r * 0.62, r * 0.2, '#ffd76a');
  if (hurtFlash > 0) {
    ctx.fillStyle = `rgba(255,60,40,${hurtFlash * 0.45})`;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#c9973f';
  ctx.stroke();
}

function drawHpBar(ctx, x, y, w, hp, maxHp, color) {
  rr(ctx, x, y, w, 26, 13);
  ctx.fillStyle = 'rgba(10,6,16,0.78)';
  ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    rr(ctx, x + 3, y + 3, (w - 6) * frac, 20, 10);
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, color);
    g.addColorStop(1, '#ffd76a');
    ctx.fillStyle = g;
    ctx.fill();
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#c9973f';
  rr(ctx, x, y, w, 26, 13);
  ctx.stroke();
  text(ctx, `♥ ${Math.max(0, hp)} / ${maxHp}`, x + w / 2, y + 14, 18, '#fff6e0', 'center', 900);
}

function badge(ctx, x, y, label, color) {
  ctx.font = '800 16px Georgia, serif';
  const w = ctx.measureText(label).width + 26;
  rr(ctx, x, y, w, 30, 15);
  ctx.fillStyle = 'rgba(14,8,22,0.85)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = color;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + 16, 16, color, 'center', 800);
  return w;
}

function drawButton(ctx, rect, label, sub, hot) {
  ctx.save();
  ctx.shadowColor = hot ? 'rgba(255,170,60,0.65)' : 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = hot ? 24 : 10;
  ctx.shadowOffsetY = 4;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  const g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  g.addColorStop(0, hot ? '#ff9a3d' : '#8a4a1e');
  g.addColorStop(1, hot ? '#c44d12' : '#5e2f10');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffd76a';
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 - (sub ? 11 : 0), 27, '#fff6e0', 'center', 900);
  if (sub) text(ctx, sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 17, 15, '#ffe0ae', 'center', 700);
  ctx.restore();
}

export function drawBattle(ctx, run, view, t) {
  const b = run.battle;
  drawHall(ctx, t);
  drawTable(ctx);

  // Rival: portrait, name, life, guard/burn, telegraphed intent.
  drawPortrait(ctx, 118, 104, 66, b.rival.hue, b.rival.suit, t, view.rivalHurt);
  text(ctx, b.rival.name, 202, 52, 27, '#fff6e0', 'left', 900);
  text(ctx, b.rival.title, 202, 80, 16, '#cbb6e8', 'left', 600);
  drawHpBar(ctx, 202, 96, 330, b.rivalHp, b.rivalMaxHp, '#e5484d');
  let bx = 202;
  if (b.rivalGuard > 0) bx += badge(ctx, bx, 132, `⛨ Guard ${b.rivalGuard}`, '#8fe3ff') + 8;
  if (b.rivalBurnTurns > 0) badge(ctx, bx, 132, `🔥 Burning ${b.rivalBurn}/turn`, '#ffb347');

  // Intent bubble — the rival's next move, always readable.
  const intent = intentText(b);
  const danger = b.intent && (b.intent.kind === 'heavy' || b.intent.kind === 'charge');
  rr(ctx, 566, 34, 330, 92, 18);
  ctx.fillStyle = danger ? 'rgba(90,14,14,0.92)' : 'rgba(20,12,34,0.92)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = danger ? '#ff6a4d' : '#c9973f';
  ctx.stroke();
  text(ctx, 'RIVAL INTENDS', 731, 58, 15, '#cbb6e8', 'center', 900);
  text(ctx, intent, 731, 94, danger ? 30 : 27, danger ? '#ffb0a0' : '#ffd76a', 'center', 900);

  // Rival's hand (backs) and the score / ladder readout.
  text(ctx, "RIVAL'S HAND", 1088, 30, 15, '#cbb6e8', 'center', 900);
  for (let i = 0; i < 5; i++) {
    drawCardBack(ctx, 928 + i * 66, 44, 62, 88, (i - 2) * 0.07, b.rival.hue);
  }
  text(ctx, `DUEL ${run.rivalIndex + 1} OF 5   ·   SCORE ${run.score}`, 640, 160, 19, '#ffe9b0', 'center', 900);

  // Cards played this turn sit in the middle of the felt.
  b.played.forEach((card, i) => {
    const n = b.played.length;
    drawCard(ctx, card, W / 2 - n * 62 + i * 124 - 58, 212, 116, 164, { angle: (i - (n - 1) / 2) * 0.06 });
  });
  if (b.played.length === 0) {
    text(ctx, 'Play cards from your hand — same suit in a row builds your combo', W / 2, 292, 20, 'rgba(255,240,210,0.75)', 'center', 600);
  }

  // Combo meter.
  if (b.combo >= 2) {
    const suit = SUITS[b.comboSuit];
    const pulse = 1 + Math.sin(t * 7) * 0.05;
    ctx.save();
    ctx.translate(150, 330);
    ctx.scale(pulse, pulse);
    drawGlyph(ctx, suit.glyph, 0, -34, 30, suit.glow);
    text(ctx, `COMBO ×${b.combo}`, 0, 16, 30, '#ffd76a', 'center', 900);
    text(ctx, `+${b.combo - 1} damage`, 0, 46, 17, '#ffe9b0', 'center', 700);
    ctx.restore();
  } else {
    text(ctx, 'EMBER burns THORN', 150, 300, 16, '#ffb347', 'center', 800);
    text(ctx, 'THORN drinks TIDE', 150, 326, 16, '#b6f09a', 'center', 800);
    text(ctx, 'TIDE douses EMBER', 150, 352, 16, '#8fe3ff', 'center', 800);
    text(ctx, 'winning suit: +2 Sundered', 150, 380, 14, '#cbb6e8', 'center', 600);
  }

  // Deck and discard piles.
  drawCardBack(ctx, 1086, 300, 84, 118, 0.04, '#4b2a7d');
  text(ctx, `DECK ${b.deck.length}`, 1128, 440, 16, '#ffe9b0', 'center', 900);
  if (b.discard.length) drawCard(ctx, b.discard[b.discard.length - 1], 1086, 452, 84, 118, { angle: -0.04, dim: true });
  text(ctx, `DISCARD ${b.discard.length}`, 1128, 592, 15, '#cbb6e8', 'center', 800);

  // The log: last moves, plain and countable.
  run.log.slice(-3).forEach((line, i) => {
    text(ctx, line, 36, 452 + i * 24, 16, 'rgba(255,240,210,0.82)', 'left', 600);
  });

  // Player: portrait, life, guard/burn, energy orbs.
  drawPortrait(ctx, 92, 622, 56, '#1d7a6b', 'tide', t + 2, view.playerHurt);
  text(ctx, 'YOU', 92, 546, 17, '#ffe9b0', 'center', 900);
  drawHpBar(ctx, 164, 606, 172, run.playerHp, run.playerMaxHp, '#57c84e');
  let px = 164;
  if (b.playerGuard > 0) px += badge(ctx, px, 562, `⛨ Guard ${b.playerGuard}`, '#8fe3ff') + 8;
  if (b.playerBurnTurns > 0) badge(ctx, px, 562, `🔥 Burning ${b.playerBurn}/turn`, '#ffb347');
  for (let i = 0; i < b.maxEnergy; i++) {
    const x = 186 + i * 46, y = 668;
    ctx.beginPath();
    ctx.arc(x, y, 19, 0, Math.PI * 2);
    const on = i < b.energy;
    const g = ctx.createRadialGradient(x - 5, y - 6, 3, x, y, 19);
    g.addColorStop(0, on ? '#ffe9a8' : '#4a3a5e');
    g.addColorStop(1, on ? '#e08a12' : '#241335');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffd76a';
    ctx.stroke();
    if (on) drawGlyph(ctx, 'flame', x, y, 10, '#7a2f0e');
  }
  text(ctx, `ENERGY ${b.energy}/${b.maxEnergy}`, 164, 640, 14, '#cbb6e8', 'left', 900);

  // Your hand, fanned; hover lifts and glows, unaffordable cards dim.
  b.hand.forEach((card, i) => {
    if (i === view.hover) return;
    const r = handCardRect(i, b.hand.length);
    drawCard(ctx, card, r.x, r.y, r.w, r.h, {
      angle: r.angle,
      dim: card.cost > b.energy,
      keyLabel: String(i + 1),
    });
  });
  if (view.hover >= 0 && b.hand[view.hover]) {
    const card = b.hand[view.hover];
    const r = handCardRect(view.hover, b.hand.length);
    drawCard(ctx, card, r.x - 14, r.y - 86, r.w + 28, r.h + 40, {
      angle: 0, glow: true, dim: card.cost > b.energy, keyLabel: String(view.hover + 1),
    });
  }

  drawButton(ctx, endTurnRect, 'END TURN', 'Space', view.hoverEnd && b.phase === 'player');
  text(ctx, `TURN ${b.turn}`, 1161, 636, 16, '#cbb6e8', 'center', 900);
  if (b.phase === 'rival') text(ctx, 'Rival is moving…', W / 2, 452, 24, '#ffb0a0', 'center', 900);

  // Card flights on top of the table.
  for (const f of fx.flights) {
    const e = 1 - Math.pow(1 - f.t, 3);
    const x = f.fromX + (f.toX - f.fromX) * e;
    const y = f.fromY + (f.toY - f.fromY) * e - Math.sin(e * Math.PI) * 70;
    drawCard(ctx, f.card, x, y, 130, 184, { angle: (1 - e) * 0.2, glow: true });
  }
  drawFx(ctx);
}

export function drawTitle(ctx, run, view, t) {
  drawHall(ctx, t);
  drawTable(ctx);
  // A fan of real cards behind the logo.
  const fan = ['inferno-bloom', 'leviathan', 'elder-oak', 'starfall', 'venom-kiss'];
  fan.forEach((id, i) => {
    drawCard(ctx, cardById(id), 258 + i * 154, 272 + Math.abs(i - 2) * 24, 168, 236,
      { angle: (i - 2) * 0.13, glow: i === 2 });
  });
  ctx.save();
  ctx.shadowColor = 'rgba(255,130,40,0.8)';
  ctx.shadowBlur = 34;
  text(ctx, 'EMBERFALL', W / 2, 118, 96, '#ffd76a', 'center', 900);
  ctx.restore();
  text(ctx, 'D U E L', W / 2, 186, 52, '#fff6e0', 'center', 900);
  text(ctx, 'Five rivals. One deck. Every intent shown before it lands.', W / 2, 232, 23, '#e8d9ff', 'center', 600);

  drawButton(ctx, playRect, '⚔  START THE DUEL', 'click or press Enter', view.hoverPlay);
  text(ctx, 'Ember burns Thorn · Thorn drinks Tide · Tide douses Ember — winning suit deals +2', W / 2, 618, 17, '#cbb6e8', 'center', 700);
  // The ladder of rivals, weakest to the Ashen Sovereign.
  RIVALS.forEach((rival, i) => {
    const x = 322 + i * 159;
    drawPortrait(ctx, x, 664, 27, rival.hue, rival.suit, t + i);
    text(ctx, `${rival.hp} HP`, x + 52, 664, 15, '#ffe9b0', 'left', 900);
  });
  drawFx(ctx);
}

export function drawDraft(ctx, run, view, t) {
  drawBattle(ctx, run, { ...view, hover: -1 }, t);
  ctx.fillStyle = 'rgba(10,5,18,0.72)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'DUEL WON — DRAFT ONE CARD', W / 2, 128, 44, '#ffd76a', 'center', 900);
  text(ctx, `Your deck grows to ${run.deckIds.length + 1} cards. Next: ${RIVALS[run.rivalIndex + 1].name}, ${RIVALS[run.rivalIndex + 1].hp} HP. You heal 8.`,
    W / 2, 176, 21, '#e8d9ff', 'center', 600);
  run.draft.forEach((card, i) => {
    const r = draftCardRect(i);
    const hot = view.hoverDraft === i;
    drawCard(ctx, card, r.x, r.y - (hot ? 18 : 0), r.w, r.h, { glow: hot, keyLabel: String(i + 1) });
  });
  text(ctx, 'Click a card, or press 1–3', W / 2, 600, 19, '#cbb6e8', 'center', 700);
  drawFx(ctx);
}

export function drawEnd(ctx, run, view, t, won) {
  drawHall(ctx, t);
  drawTable(ctx);
  if (won) {
    for (let i = 0; i < 5; i++) drawPortrait(ctx, 322 + i * 159, 492, 38, RIVALS[i].hue, RIVALS[i].suit, t + i);
  } else {
    drawPortrait(ctx, 292, 356, 64, RIVALS[run.rivalIndex].hue, RIVALS[run.rivalIndex].suit, t);
    drawPortrait(ctx, 988, 356, 64, '#1d7a6b', 'tide', t + 2, 0.55);
    text(ctx, 'VS', 292, 448, 20, '#cbb6e8', 'center', 900);
    text(ctx, 'YOU, FOLDED', 988, 448, 20, '#ff9a8a', 'center', 900);
  }
  ctx.save();
  ctx.shadowColor = won ? 'rgba(255,200,60,0.85)' : 'rgba(255,60,40,0.7)';
  ctx.shadowBlur = 32;
  text(ctx, won ? '🏆 CHAMPION OF THE TABLE' : 'THE TABLE KEEPS YOUR CHAIR', W / 2, 140, won ? 62 : 56,
    won ? '#ffd76a' : '#ff9a8a', 'center', 900);
  ctx.restore();
  text(ctx, won
    ? 'The Ashen Sovereign folds. All five rivals beaten — the hall is yours.'
    : `${RIVALS[run.rivalIndex].name} wins duel ${run.rivalIndex + 1} of 5. Your cards are gathered up.`,
    W / 2, 202, 23, '#e8d9ff', 'center', 600);

  const rows = [
    ['FINAL SCORE', run.score.toLocaleString('en-US')],
    ['DUELS WON', `${run.duelsWon} / 5`],
    ['CARDS PLAYED', String(run.cardsPlayed)],
    ['BIGGEST SINGLE HIT', `${run.biggestHit} damage`],
    ['DECK SIZE', `${run.deckIds.length} cards`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 262 + i * 42;
    rr(ctx, 440, y - 18, 400, 36, 10);
    ctx.fillStyle = 'rgba(20,12,34,0.8)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(201,151,63,0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, label, 462, y, 17, '#cbb6e8', 'left', 800);
    text(ctx, value, 818, y, 20, '#ffd76a', 'right', 900);
  });
  drawButton(ctx, restartRect, won ? 'PLAY AGAIN' : 'DUEL AGAIN', 'click or press Enter', view.hoverRestart);
  drawFx(ctx);
}
