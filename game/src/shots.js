// Emberfall Duel — deterministic showcase scenes for screenshots (?shot=…).
// Each scene is the real game state, arranged at its most readable moment:
// cover = mid-duel vs Ser Kaida, then title, victory and defeat.

import { makeCard } from './cards.js';
import { startBattle } from './state.js';
import { burst, embers, floater } from './effects.js';

let uid = 9000;
const cards = (ids) => ids.map((id) => makeCard(id, uid++));

export function setupShot(run, name) {
  if (name === 'title') {
    run.screen = 'title';
    return;
  }
  if (name === 'victory' || name === 'defeat') {
    run.rivalIndex = name === 'victory' ? 4 : 3;
    run.duelsWon = name === 'victory' ? 5 : 3;
    run.score = name === 'victory' ? 6840 : 3120;
    run.cardsPlayed = name === 'victory' ? 47 : 31;
    run.biggestHit = 21;
    run.deckIds = run.deckIds.concat(['inferno-bloom', 'elder-oak', 'starfall', 'leviathan'].slice(0, run.duelsWon));
    run.playerHp = name === 'victory' ? 17 : 0;
    run.screen = name;
    if (name === 'victory') {
      burst(640, 300, '#ffd76a', 60, 340);
      burst(360, 380, '#ff7a2f', 40, 280);
      burst(920, 380, '#2fb7d8', 40, 280);
    }
    return;
  }
  // Cover: duel 4 against Ser Kaida, mid-combo, heavy blow telegraphed.
  run.rivalIndex = 3;
  run.score = 2480;
  run.duelsWon = 3;
  run.cardsPlayed = 29;
  run.biggestHit = 18;
  run.playerHp = 24;
  run.deckIds = run.deckIds.concat(['inferno-bloom', 'elder-oak', 'leviathan']);
  startBattle(run);
  const b = run.battle;
  b.rivalHp = 31;
  b.rivalGuard = 4;
  b.rivalBurn = 3;
  b.rivalBurnTurns = 2;
  b.playerGuard = 8;
  b.turn = 6;
  b.energy = 3;
  b.maxEnergy = 4;
  b.comboSuit = 'tide';
  b.combo = 3;
  b.intent = { kind: 'heavy', dmg: 19 };
  b.hand = cards(['leviathan', 'riptide-cut', 'mist-veil', 'seedburst', 'starfall']);
  b.played = cards(['undertow', 'cold-snap']);
  b.deck = cards(['spark-jab', 'moonwell', 'briar-wall', 'kindling', 'cinder-lance', 'wild-growth', 'ashen-ward', 'second-wind', 'bramble-snap']);
  b.discard = cards(['spark-jab', 'riptide-cut', 'duellists-coin']);
  run.log = [
    'Undertow hits for 8. Combo ×2!',
    'Cold Snap: Sundered! Combo ×3!',
    'Guard up — 19 damage is coming.',
  ];
  burst(640, 300, '#8fe3ff', 34, 300);
  embers(118, 60, '#ffb347', 16);
  floater(452, 196, '-13', '#ffd76a', 46);
  floater(848, 262, 'SUNDERED!', '#8fe3ff', 30);
}
