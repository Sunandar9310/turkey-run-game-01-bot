// A tiny seeded random generator (mulberry32). The same seed replays the same
// farm, which is what makes the screenshot scenes repeatable and the game
// fair to practise: nothing in the world rolls dice the seed did not fix.
export function createRandom(seed) {
  let state = seed | 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one entry from a weighted table: [[weight, value], ...].
export function pickWeighted(random, table) {
  let total = 0;
  for (const [weight] of table) total += weight;
  let roll = random() * total;
  for (const [weight, value] of table) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return table[table.length - 1][1];
}
