// Sunny Patch — a tiny seeded random number generator, so a screenshot
// scene staged with a seed always looks the same. One clear job: randomness.

/** Mulberry32: small, fast, deterministic for a 32-bit seed. */
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from a generator made by makeRandom. */
export function randomInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Pick one item from an array with a generator made by makeRandom. */
export function randomPick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
