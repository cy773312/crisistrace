/**
 * Standard PRNG v2 — xoshiro128** with SplitMix64 seed derivation.
 *
 * This is a NEW model-version module. It does not change the frozen v1
 * implementation in `rng.js`; the engine must select v2 explicitly.
 *
 * Design goals:
 * - standard, documented 32-bit PRNG (xoshiro128**);
 * - 64-bit seed derivation via FNV-1a + SplitMix64, with explicit domain
 *   separation;
 * - deterministic streams per (master seed, domain, actor, round, stream);
 * - no claim of cryptographic security or statistical certification.
 *
 * References: Blackman & Vigna, xoshiro/xoroshiro generators; Steele et al.,
 * SplitMix. Verify the reference implementation and license before release.
 */

const MASK64 = (1n << 64n) - 1n;

function rotl32(x, k) {
  return ((x << k) | (x >>> (32 - k))) >>> 0;
}

function splitmix64Next(state) {
  const nextState = (state + 0x9e3779b97f4a7c15n) & MASK64;
  let z = nextState;
  z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK64;
  z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & MASK64;
  z = (z ^ (z >> 31n)) & MASK64;
  return { state: nextState, value: z };
}

/**
 * Create a xoshiro128** generator from a 64-bit seed.
 * @param {number|bigint|string} seed
 * @returns {() => number} uniform [0,1)
 */
export function 创建随机数V2(seed = 1n) {
  let x = BigInt(seed) & MASK64;
  const s = new Uint32Array(4);
  for (let i = 0; i < 4; i += 1) {
    const next = splitmix64Next(x);
    x = next.state;
    s[i] = Number(next.value & 0xffffffffn);
  }
  // xoshiro requires a non-zero state.
  if ((s[0] | s[1] | s[2] | s[3]) === 0) s[0] = 1;

  return function 随机() {
    const result = Math.imul(rotl32(Math.imul(s[1], 5) >>> 0, 7), 9) >>> 0;
    const t = (s[1] << 9) >>> 0;
    s[2] = (s[2] ^ s[0]) >>> 0;
    s[3] = (s[3] ^ s[1]) >>> 0;
    s[1] = (s[1] ^ s[2]) >>> 0;
    s[0] = (s[0] ^ s[3]) >>> 0;
    s[2] = (s[2] ^ t) >>> 0;
    s[3] = rotl32(s[3], 11);
    return result / 4294967296;
  };
}

function fnv1a64(text) {
  let h = 0xcbf29ce484222325n;
  for (let i = 0; i < text.length; i += 1) {
    h ^= BigInt(text.charCodeAt(i));
    h = (h * 0x100000001b3n) & MASK64;
  }
  return h;
}

/**
 * Derive a 64-bit stream seed from an explicit domain and slot.
 * The domain string is deliberately included so that decision, parameter,
 * Monte Carlo, sensitivity, and counterfactual streams cannot silently share
 * seeds.
 *
 * @param {object} options
 * @param {number|bigint|string} [options.masterSeed=1]
 * @param {string} [options.domain='decision']
 * @param {string|number} [options.actorId='']
 * @param {number} [options.round=0]
 * @param {number} [options.streamIndex=0]
 * @returns {bigint} 64-bit seed
 */
export function 派生流种子V2({
  masterSeed = 1,
  domain = 'decision',
  actorId = '',
  round = 0,
  streamIndex = 0,
} = {}) {
  const text = `${domain}|${String(masterSeed)}|${String(actorId)}|${String(round)}|${String(streamIndex)}`;
  const hashed = fnv1a64(text);
  return splitmix64Next(hashed).value;
}

/**
 * Create a named stream. Same slot -> same sequence; different domain/slot ->
 * a different derived seed (subject to the 64-bit collision test).
 *
 * @param {object} options see 派生流种子V2
 * @returns {{streamId: string, seed: string, rand: () => number}}
 */
export function 创建流V2({
  masterSeed = 1,
  domain = 'decision',
  actorId = '',
  round = 0,
  streamIndex = 0,
} = {}) {
  const seed = 派生流种子V2({ masterSeed, domain, actorId, round, streamIndex });
  return {
    streamId: `${domain}:${String(masterSeed)}:${String(actorId)}:${String(round)}:${String(streamIndex)}`,
    seed: seed.toString(16).padStart(16, '0'),
    rand: 创建随机数V2(seed),
  };
}

export const 随机流版本 = 'xoshiro128**+splitmix64/v2';
