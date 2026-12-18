// Emberfall Duel — juice: particles, floating numbers, screen shake, card flights.

export const fx = {
  particles: [],
  floaters: [],
  flights: [],       // cards animating from hand to the played zone
  shake: 0,
  flash: 0,
  flashColor: '#ffffff',
};

export function burst(x, y, color, count = 26, speed = 260) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.25 + Math.random() * 0.95);
    fx.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90,
      life: 0, ttl: 0.45 + Math.random() * 0.55,
      size: 2 + Math.random() * 4.5, color,
    });
  }
}

export function embers(x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    fx.particles.push({
      x: x + (Math.random() - 0.5) * 90, y,
      vx: (Math.random() - 0.5) * 40, vy: -60 - Math.random() * 110,
      life: 0, ttl: 0.8 + Math.random() * 0.9,
      size: 1.6 + Math.random() * 3, color,
    });
  }
}

export function floater(x, y, text, color = '#ffd76a', size = 34) {
  fx.floaters.push({ x, y, text, color, size, life: 0, ttl: 1.15 });
}

export function shake(amount) { fx.shake = Math.max(fx.shake, amount); }

export function flash(color, strength = 0.35) {
  fx.flashColor = color;
  fx.flash = Math.max(fx.flash, strength);
}

export function flyCard(card, fromX, fromY, toX, toY) {
  fx.flights.push({ card, fromX, fromY, toX, toY, t: 0 });
}

export function updateFx(dt) {
  for (const p of fx.particles) {
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 340 * dt;
    p.vx *= 0.985;
  }
  fx.particles = fx.particles.filter((p) => p.life < p.ttl);
  for (const f of fx.floaters) { f.life += dt; f.y -= 52 * dt; }
  fx.floaters = fx.floaters.filter((f) => f.life < f.ttl);
  for (const f of fx.flights) f.t += dt * 2.6;
  fx.flights = fx.flights.filter((f) => f.t < 1);
  fx.shake = Math.max(0, fx.shake - dt * 26);
  fx.flash = Math.max(0, fx.flash - dt * 1.6);
}

export function drawFx(ctx) {
  for (const p of fx.particles) {
    const a = 1 - p.life / p.ttl;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * a + 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of fx.floaters) {
    const a = Math.min(1, (f.ttl - f.life) / 0.35);
    const pop = 1 + 0.35 * Math.max(0, 1 - f.life * 6);
    ctx.globalAlpha = a;
    ctx.font = `900 ${Math.round(f.size * pop)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(20,8,4,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
