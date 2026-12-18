// Emberfall Duel — battle state, the five rivals, and every rule of the duel.
// The rival always telegraphs its next move (intent), so each hand is a decision:
// race it, guard through it, weaken it, or build a same-suit combo for the burst.

import { STARTER_DECK, makeCard, shuffle, suitAdvantage } from './cards.js';

export const RIVALS = [
  { name: 'Pippa the Kindler', suit: 'ember', hp: 34, hue: '#ff7a2f', title: 'Apprentice of the First Spark',
    moves: [ { kind: 'strike', dmg: 6 }, { kind: 'strike', dmg: 7 }, { kind: 'guard', guard: 6 } ] },
  { name: 'Maris of the Low Tide', suit: 'tide', hp: 46, hue: '#2fb7d8', title: 'She counts your cards aloud',
    moves: [ { kind: 'strike', dmg: 8 }, { kind: 'drain', dmg: 6, heal: 4 }, { kind: 'guard', guard: 9 } ] },
  { name: 'Old Bramblewick', suit: 'thorn', hp: 58, hue: '#57c84e', title: 'Rooted. Patient. Poisonous.',
    moves: [ { kind: 'hex', dmg: 4, burn: 3 }, { kind: 'strike', dmg: 10 }, { kind: 'guard', guard: 12 } ] },
  { name: 'Ser Kaida, Ember Knight', suit: 'ember', hp: 72, hue: '#ff5252', title: 'Her lance has a waiting list',
    moves: [ { kind: 'strike', dmg: 11 }, { kind: 'charge' }, { kind: 'heavy', dmg: 19 }, { kind: 'guard', guard: 10 } ] },
  { name: 'The Ashen Sovereign', suit: 'star', hp: 92, hue: '#c9a7ff', title: 'Last hand of the last table',
    moves: [ { kind: 'strike', dmg: 12 }, { kind: 'hex', dmg: 6, burn: 4 }, { kind: 'charge' }, { kind: 'heavy', dmg: 23 }, { kind: 'drain', dmg: 9, heal: 7 } ] },
];

let uidCounter = 1;

export function newRun(rng) {
  return {
    rng,
    screen: 'title',           // title | battle | draft | victory | defeat
    rivalIndex: 0,
    playerHp: 36, playerMaxHp: 36,
    deckIds: STARTER_DECK.slice(),
    score: 0, duelsWon: 0, cardsPlayed: 0, biggestHit: 0,
    battle: null, draft: null, log: [],
    muted: false,
  };
}

export function startBattle(run) {
  const rival = RIVALS[run.rivalIndex];
  const deck = shuffle(run.deckIds.map((id) => makeCard(id, uidCounter++)), run.rng);
  const battle = {
    rival, rivalHp: rival.hp, rivalMaxHp: rival.hp, rivalGuard: 0, rivalBurn: 0, rivalBurnTurns: 0,
    playerGuard: 0, playerBurn: 0, playerBurnTurns: 0,
    deck, hand: [], discard: [], played: [],
    energy: 3, maxEnergy: 3, turn: 1,
    comboSuit: null, combo: 0,
    intent: null, moveIndex: 0, weakened: 0,
    phase: 'player',           // player | rival | over
    lastPlayedAt: 0,
  };
  run.battle = battle;
  run.screen = 'battle';
  drawCards(run, 5);
  rollIntent(run);
  log(run, `${rival.name} sits down. ${rival.title}.`);
  return battle;
}

export function log(run, text) {
  run.log.push(text);
  if (run.log.length > 4) run.log.shift();
}

export function drawCards(run, n) {
  const b = run.battle;
  for (let i = 0; i < n; i++) {
    if (b.hand.length >= 7) return;
    if (b.deck.length === 0) {
      if (b.discard.length === 0) return;
      b.deck = shuffle(b.discard, run.rng);
      b.discard = [];
      log(run, 'The discard pile is shuffled back in.');
    }
    b.hand.push(b.deck.pop());
  }
}

export function rollIntent(run) {
  const b = run.battle;
  const moves = b.rival.moves;
  // Mostly cycle the pattern so it can be read; sometimes repeat a strike.
  let move = moves[b.moveIndex % moves.length];
  b.moveIndex++;
  if (move.kind === 'heavy' && b.intent?.kind !== 'charge') move = { kind: 'charge' };
  b.intent = { ...move };
  b.weakened = 0;
}

export function intentText(b) {
  const m = b.intent;
  if (!m) return '';
  const dmg = Math.max(0, (m.dmg || 0) - b.weakened);
  switch (m.kind) {
    case 'strike': return `Strikes for ${dmg}`;
    case 'heavy': return `UNLEASHES ${dmg}!`;
    case 'charge': return 'Charging a heavy blow…';
    case 'guard': return `Guards +${m.guard}`;
    case 'hex': return `Hexes ${dmg} + burn ${m.burn}`;
    case 'drain': return `Drains ${dmg}, heals ${m.heal}`;
    default: return '';
  }
}

// Play hand[index]. Returns an event list the renderer turns into juice.
export function playCard(run, index) {
  const b = run.battle;
  const events = [];
  if (!b || b.phase !== 'player') return events;
  const card = b.hand[index];
  if (!card || card.cost > b.energy) { events.push({ type: 'denied' }); return events; }

  b.hand.splice(index, 1);
  b.energy -= card.cost;
  b.played.push(card);
  run.cardsPlayed++;

  // Combo: same suit as the previous card this turn grows the streak.
  if (card.suit === b.comboSuit) b.combo++;
  else { b.comboSuit = card.suit; b.combo = 1; }

  let dmg = card.dmg || 0;
  if (card.combo) dmg += card.combo * Math.max(0, b.combo - 1);
  if (dmg > 0 && b.combo >= 2) dmg += b.combo - 1;
  const sundered = dmg > 0 && suitAdvantage(card.suit, b.rival.suit);
  if (sundered) dmg += 2;

  if (dmg > 0) {
    const blocked = Math.min(b.rivalGuard, dmg);
    b.rivalGuard -= blocked;
    const through = dmg - blocked;
    b.rivalHp -= through;
    run.score += through * 10;
    run.biggestHit = Math.max(run.biggestHit, through);
    events.push({ type: 'hit', amount: through, blocked, sundered, suit: card.suit, combo: b.combo });
    log(run, `${card.name} hits for ${through}${sundered ? ' — Sundered! (+2)' : ''}${b.combo >= 2 ? ` Combo ×${b.combo}!` : ''}`);
  }
  if (card.guard) { b.playerGuard += card.guard; events.push({ type: 'guard', amount: card.guard }); }
  if (card.heal) {
    const healed = Math.min(run.playerMaxHp - run.playerHp, card.heal);
    run.playerHp += healed;
    events.push({ type: 'heal', amount: healed });
  }
  if (card.burn) {
    b.rivalBurn = Math.max(b.rivalBurn, card.burn);
    b.rivalBurnTurns = 2;
    events.push({ type: 'burn', amount: card.burn });
    log(run, `${b.rival.name} is burning (${card.burn}/turn).`);
  }
  if (card.weaken) { b.weakened += card.weaken; events.push({ type: 'weaken', amount: card.weaken }); }
  if (card.energy) { b.energy += card.energy; events.push({ type: 'energy', amount: card.energy }); }
  if (card.draw) { drawCards(run, card.draw); events.push({ type: 'draw', amount: card.draw }); }
  events.push({ type: 'played', card });

  if (b.rivalHp <= 0) winDuel(run, events);
  return events;
}

function winDuel(run, events) {
  const b = run.battle;
  b.phase = 'over';
  b.rivalHp = 0;
  run.duelsWon++;
  const bonus = 250 + run.rivalIndex * 150 + Math.max(0, run.playerHp) * 5;
  run.score += bonus;
  events.push({ type: 'duelWon', bonus });
  log(run, `${b.rival.name} folds. +${bonus} score.`);
}

// End the player's turn; the rival acts on its telegraphed intent.
// Returns events; the caller animates, then calls beginPlayerTurn.
export function rivalTurn(run) {
  const b = run.battle;
  const events = [];
  if (!b || b.phase !== 'player') return events;
  b.phase = 'rival';
  b.discard.push(...b.hand, ...b.played);
  b.hand = []; b.played = [];
  b.combo = 0; b.comboSuit = null;

  if (b.rivalBurnTurns > 0 && b.rivalBurn > 0) {
    b.rivalHp -= b.rivalBurn;
    b.rivalBurnTurns--;
    events.push({ type: 'burnTick', amount: b.rivalBurn, who: 'rival' });
    if (b.rivalHp <= 0) { winDuel(run, events); return events; }
  }
  if (b.playerBurnTurns > 0 && b.playerBurn > 0) {
    run.playerHp -= b.playerBurn;
    b.playerBurnTurns--;
    events.push({ type: 'burnTick', amount: b.playerBurn, who: 'player' });
    if (run.playerHp <= 0) { loseRun(run, events); return events; }
  }

  const m = b.intent;
  const dmg = Math.max(0, (m.dmg || 0) - b.weakened);
  if (dmg > 0) {
    const blocked = Math.min(b.playerGuard, dmg);
    b.playerGuard -= blocked;
    const through = dmg - blocked;
    run.playerHp -= through;
    events.push({ type: 'rivalHit', amount: through, blocked, kind: m.kind });
    log(run, through > 0
      ? `${b.rival.name} hits you for ${through}${blocked ? ` (${blocked} guarded)` : ''}.`
      : `Your guard swallows the blow whole.`);
    if (b.playerGuard > 0 && through === 0) { /* thorns flavour lives in the log */ }
  }
  if (m.kind === 'guard') { b.rivalGuard += m.guard; events.push({ type: 'rivalGuard', amount: m.guard }); }
  if (m.kind === 'charge') { events.push({ type: 'charge' }); log(run, `${b.rival.name} is charging — guard or finish it!`); }
  if (m.kind === 'hex') { b.playerBurn = Math.max(b.playerBurn, m.burn); b.playerBurnTurns = 2; }
  if (m.kind === 'drain') { b.rivalHp = Math.min(b.rivalMaxHp, b.rivalHp + m.heal); }

  if (run.playerHp <= 0) { loseRun(run, events); return events; }
  return events;
}

export function beginPlayerTurn(run) {
  const b = run.battle;
  if (!b || b.phase === 'over') return;
  b.turn++;
  b.phase = 'player';
  b.playerGuard = 0;
  if (b.turn % 3 === 0 && b.maxEnergy < 5) { b.maxEnergy++; log(run, `Energy grows to ${b.maxEnergy}.`); }
  b.energy = b.maxEnergy;
  drawCards(run, 5);
  rollIntent(run);
}

function loseRun(run, events) {
  run.playerHp = 0;
  if (run.battle) run.battle.phase = 'over';
  events.push({ type: 'runLost' });
}
