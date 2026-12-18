// Emberfall Duel — the three suits and every card in the game.
// Suits form a triangle: Ember burns Thorn, Thorn drinks Tide, Tide douses Ember.
// A card played into its winning matchup deals +2 damage ("Sundered!").

export const SUITS = {
  ember: { name: 'Ember', color: '#ff7a2f', deep: '#8a2f0e', glow: '#ffb347', beats: 'thorn', glyph: 'flame' },
  tide:  { name: 'Tide',  color: '#2fb7d8', deep: '#0d4a63', glow: '#8fe3ff', beats: 'ember', glyph: 'drop' },
  thorn: { name: 'Thorn', color: '#57c84e', deep: '#1d5c26', glow: '#b6f09a', beats: 'tide',  glyph: 'leaf' },
  star:  { name: 'Star',  color: '#c9a7ff', deep: '#4b2a7d', glow: '#ecd9ff', beats: null,    glyph: 'star' },
};

export function suitAdvantage(attackSuit, defendSuit) {
  return SUITS[attackSuit] && SUITS[attackSuit].beats === defendSuit;
}

// cost = energy, dmg = damage, guard = block this rival turn, heal, draw,
// burn = damage at the start of the rival's next 2 turns, energy = refund,
// weaken = shave the rival's telegraphed attack, combo = bonus per combo step.
export const CARD_POOL = [
  { id: 'spark-jab',    name: 'Spark Jab',    suit: 'ember', cost: 1, dmg: 4,  text: 'Deal 4. Quick and rude.' },
  { id: 'cinder-lance', name: 'Cinder Lance', suit: 'ember', cost: 2, dmg: 7,  text: 'Deal 7.' },
  { id: 'inferno-bloom',name: 'Inferno Bloom',suit: 'ember', cost: 3, dmg: 10, burn: 3, text: 'Deal 10. Burn 3 for 2 turns.', rare: true },
  { id: 'kindling',     name: 'Kindling',     suit: 'ember', cost: 0, draw: 1, text: 'Draw 1. Feed the combo.' },
  { id: 'ashen-ward',   name: 'Ashen Ward',   suit: 'ember', cost: 1, guard: 6, dmg: 2, text: 'Gain 6 Guard. Deal 2.' },
  { id: 'phoenix-gift', name: 'Phoenix Gift', suit: 'ember', cost: 2, heal: 6, draw: 1, text: 'Heal 6. Draw 1.', rare: true },

  { id: 'riptide-cut',  name: 'Riptide Cut',  suit: 'tide',  cost: 1, dmg: 5,  text: 'Deal 5.' },
  { id: 'mist-veil',    name: 'Mist Veil',    suit: 'tide',  cost: 1, guard: 8, text: 'Gain 8 Guard.' },
  { id: 'moonwell',     name: 'Moonwell',     suit: 'tide',  cost: 1, heal: 5, guard: 3, text: 'Heal 5. Gain 3 Guard.' },
  { id: 'undertow',     name: 'Undertow',     suit: 'tide',  cost: 2, dmg: 6, draw: 1, text: 'Deal 6. Draw 1.' },
  { id: 'leviathan',    name: 'Leviathan Wake', suit: 'tide', cost: 3, dmg: 9, guard: 6, text: 'Deal 9. Gain 6 Guard.', rare: true },
  { id: 'cold-snap',    name: 'Cold Snap',    suit: 'tide',  cost: 1, dmg: 3, weaken: 4, text: 'Deal 3. Rival attack -4.' },

  { id: 'bramble-snap', name: 'Bramble Snap', suit: 'thorn', cost: 1, dmg: 4, burn: 2, text: 'Deal 4. Poison 2 for 2 turns.' },
  { id: 'briar-wall',   name: 'Briar Wall',   suit: 'thorn', cost: 1, guard: 7, text: 'Gain 7 Guard. Thorns bite back 2.' },
  { id: 'seedburst',    name: 'Seedburst',    suit: 'thorn', cost: 2, dmg: 5, combo: 3, text: 'Deal 5, +3 per combo step.' },
  { id: 'venom-kiss',   name: 'Venom Kiss',   suit: 'thorn', cost: 2, dmg: 3, burn: 4, text: 'Deal 3. Poison 4 for 2 turns.', rare: true },
  { id: 'elder-oak',    name: 'Elder Oak',    suit: 'thorn', cost: 3, guard: 12, heal: 4, text: 'Gain 12 Guard. Heal 4.', rare: true },
  { id: 'wild-growth',  name: 'Wild Growth',  suit: 'thorn', cost: 1, energy: 1, draw: 1, text: 'Gain 1 energy. Draw 1.' },

  { id: 'starfall',     name: 'Starfall',     suit: 'star',  cost: 3, dmg: 13, text: 'Deal 13. The sky objects.', rare: true },
  { id: 'second-wind',  name: 'Second Wind',  suit: 'star',  cost: 0, heal: 3, text: 'Heal 3.' },
  { id: 'duellists-coin', name: "Duellist's Coin", suit: 'star', cost: 1, dmg: 6, draw: 1, text: 'Deal 6. Draw 1. Heads, you win.' },
];

export const cardById = (id) => CARD_POOL.find((c) => c.id === id);

// The 20-card starting deck: a taste of all three suits so combo lines exist.
export const STARTER_DECK = [
  'spark-jab', 'spark-jab', 'cinder-lance', 'kindling', 'ashen-ward',
  'riptide-cut', 'riptide-cut', 'mist-veil', 'moonwell', 'undertow',
  'bramble-snap', 'bramble-snap', 'briar-wall', 'seedburst', 'wild-growth',
  'cold-snap', 'second-wind', 'duellists-coin', 'spark-jab', 'riptide-cut',
];

export function makeCard(id, uid) {
  return { ...cardById(id), uid };
}

export function shuffle(deck, rng) {
  const out = deck.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Three draft choices after a won duel: one rare guaranteed, no duplicates.
export function draftChoices(rng) {
  const rares = CARD_POOL.filter((c) => c.rare);
  const commons = CARD_POOL.filter((c) => !c.rare);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const chosen = [pick(rares)];
  while (chosen.length < 3) {
    const c = pick(commons);
    if (!chosen.includes(c)) chosen.push(c);
  }
  return shuffle(chosen, rng);
}
