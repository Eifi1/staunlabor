/**
 * The chain of blocks (`experiments.blockchain`): the browser port of the engine's `hash_chain.py`, held to it by
 * `simulate/cases/blockchain.json`. Five entries, each sealed with the fingerprint of the block before it; one forged and the blocks
 * after it made anew one by one; and the forger's chance to draw level with everybody else.
 *
 * SHA-256 is written out here because the browser's own answers only later (`crypto.subtle` gives promises), one block at a time,
 * and the search for a nonce asks it thousands of times.
 */

/** The cash book: who pays whom how much; part of what is hashed, so the same in every language. */
export const ENTRIES = [
  ["Anna", "Ben", 5],
  ["Ben", "Carla", 3],
  ["Carla", "Anna", 2],
  ["Anna", "Dario", 4],
  ["Dario", "Ben", 1],
] as const;
/** What a forged amount is multiplied by. */
const FORGED_TIMES = 10;
/** What stands in the first block, which has none before it. */
const NOTHING_BEFORE = "0".repeat(64);
export const FINGERPRINT_BITS = 256;
/** The page's bounds, as the engine has them. */
export const MOST_BITS = 12;
export const LEAST_SHARE = 0.01;
export const MOST_SHARE = 0.6;
export const MOST_BEHIND = 30;
/** The chance below which the table calls an entry settled. */
export const SETTLED = 0.001;

export interface Setup {
  bits: number;
  altered: number;
  share: number;
  behind: number;
}

/** One block as it stands; `linked`: it names the fingerprint of the block before; `worked`: its own begins with zeros enough. */
export interface Block {
  amount: number;
  before: string;
  nonce: number;
  own: string;
  linked: boolean;
  worked: boolean;
}

/** The engine's `Figures`. */
interface BlockchainFigures {
  tries_mean: number;
  to_remake: number;
  tries_forged: number;
  bits_turned: number;
  chance: number;
}

/** The first 64 primes, whose roots' fractions are SHA-256's constants (FIPS 180-4, §§ 4.2.2 and 5.3.3). */
const PRIMES = Array.from({ length: 312 }, (_, n) => n).filter(
  (n) => n > 1 && Array.from({ length: n }, (_, d) => d).every((d) => d < 2 || n % d !== 0),
);
/** The first 32 bits of a root's fraction: the root taken as a whole number of 2⁻³², which a double's own root is too coarse for. */
function fraction(prime: number, root: 2 | 3): number {
  const whole = BigInt(prime) << BigInt(32 * root);
  const power = BigInt(root);
  let guess = BigInt(Math.floor(prime ** (1 / root) * 2 ** 32));
  while (guess ** power > whole) guess -= 1n;
  while ((guess + 1n) ** power <= whole) guess += 1n;
  return Number(guess & 0xffffffffn) | 0;
}
export const ROUND = Int32Array.from(PRIMES, (prime) => fraction(prime, 3));
export const START = Int32Array.from(PRIMES.slice(0, 8), (prime) => fraction(prime, 2));

export const turn = (x: number, by: number) => (x >>> by) | (x << (32 - by));

/** One 64-byte block of the message worked into the state (FIPS 180-4, § 6.2.2); `w` holds the block in its first 16 words. */
function compress(state: Int32Array, w: Int32Array): void {
  for (let t = 16; t < 64; t++) {
    const x = w[t - 15];
    const y = w[t - 2];
    const s0 = turn(x, 7) ^ turn(x, 18) ^ (x >>> 3);
    const s1 = turn(y, 17) ^ turn(y, 19) ^ (y >>> 10);
    w[t] = w[t - 16] + s0 + w[t - 7] + s1;
  }
  let a = state[0];
  let b = state[1];
  let c = state[2];
  let d = state[3];
  let e = state[4];
  let f = state[5];
  let g = state[6];
  let h = state[7];
  for (let t = 0; t < 64; t++) {
    const s1 = turn(e, 6) ^ turn(e, 11) ^ turn(e, 25);
    const one = (h + s1 + ((e & f) ^ (~e & g)) + ROUND[t] + w[t]) | 0;
    const s0 = turn(a, 2) ^ turn(a, 13) ^ turn(a, 22);
    const two = (s0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    h = g;
    g = f;
    f = e;
    e = (d + one) | 0;
    d = c;
    c = b;
    b = a;
    a = (one + two) | 0;
  }
  state[0] += a;
  state[1] += b;
  state[2] += c;
  state[3] += d;
  state[4] += e;
  state[5] += f;
  state[6] += g;
  state[7] += h;
}

/** SHA-256 of a text of plain letters, as eight 32-bit words. */
function digest(text: string): Int32Array {
  const state = Int32Array.from(START);
  const w = new Int32Array(64);
  // The text, a one bit, zeros, and the length in bits in the last word.
  const blocks = Math.ceil((text.length + 9) / 64);
  for (let block = 0; block < blocks; block++) {
    w.fill(0);
    for (let k = 0; k < 64; k++) {
      const at = block * 64 + k;
      const byte = at < text.length ? text.charCodeAt(at) : at === text.length ? 0x80 : 0;
      w[k >> 2] |= byte << (24 - 8 * (k & 3));
    }
    if (block === blocks - 1) w[15] = text.length * 8;
    compress(state, w);
  }
  return state;
}

/** The same as 64 hexadecimal digits. */
const hexed = (words: Int32Array) => Array.from(words, (word) => (word >>> 0).toString(16).padStart(8, "0")).join("");

function ownOf(number: number, amount: number, before: string, nonce: number): Int32Array {
  const [payer, payee] = ENTRIES[number - 1];
  return digest(`${number}|${payer} > ${payee}: ${amount}|${before}|${nonce}`);
}

/** Whether a fingerprint begins with so many zero bits. */
const isWorked = (own: Int32Array, bits: number) => own[0] >>> 0 < 2 ** (32 - bits);

/** A block made: the nonce counted up from 0 until its fingerprint begins with zeros enough. */
function seal(number: number, amount: number, before: string, bits: number): Block {
  let nonce = 0;
  let own = ownOf(number, amount, before, nonce);
  while (!isWorked(own, bits)) {
    nonce += 1;
    own = ownOf(number, amount, before, nonce);
  }
  return { amount, before, nonce, own: hexed(own), linked: true, worked: true };
}

/** Block `at` has another fingerprint: whether the next one still names it. */
function relink(chain: Block[], at: number): void {
  const after = chain[at + 1];
  if (after) chain[at + 1] = { ...after, linked: after.before === chain[at].own };
}

/** The chain untouched; and, if an entry is forged, then with 0, 1, 2 … blocks made anew, down to the last. */
export function stages({ bits, altered }: Pick<Setup, "bits" | "altered">): Block[][] {
  const within = (value: number, most: number) => Number.isInteger(value) && value >= 0 && value <= most;
  if (!within(bits, MOST_BITS)) throw new Error(`a fingerprint here begins with 0 to ${MOST_BITS} zero bits`);
  if (!within(altered, ENTRIES.length)) {
    throw new Error(`the forged entry is one of ${ENTRIES.length}, or 0 for none`);
  }
  const chain: Block[] = [];
  ENTRIES.forEach(([, , amount], k) => {
    chain.push(seal(k + 1, amount, k > 0 ? chain[k - 1].own : NOTHING_BEFORE, bits));
  });
  const found = [[...chain]];
  if (altered === 0) return found;
  const first = altered - 1;
  const old = chain[first];
  const amount = old.amount * FORGED_TIMES;
  const own = ownOf(altered, amount, old.before, old.nonce);
  chain[first] = { ...old, amount, own: hexed(own), worked: isWorked(own, bits) };
  relink(chain, first);
  found.push([...chain]);
  for (let k = first; k < chain.length; k++) {
    chain[k] = seal(k + 1, chain[k].amount, k > 0 ? chain[k - 1].own : NOTHING_BEFORE, bits);
    relink(chain, k);
    found.push([...chain]);
  }
  return found;
}

/** The chance that a forger with this share of the computing power ever draws level, once the others have found so many blocks. */
export function catchUp(share: number, behind: number): number {
  if (!(share > 0 && share < 1)) throw new Error("a share of the computing power lies between 0 and 1");
  if (!(Number.isInteger(behind) && behind >= 0)) throw new Error("the others' blocks are counted from 0");
  if (behind === 0 || share >= 0.5) return 1;
  let term = share ** behind;
  let total = term;
  for (let k = 1; k < behind; k++) {
    term *= ((behind + k - 1) / k) * (1 - share);
    total += term;
  }
  return 2 * total;
}

/** How many blocks have to follow until that chance is below `SETTLED`. */
export function blocksToWait(share: number): number {
  if (!(share > 0 && share < 0.5)) throw new Error("with half the computing power no wait is long enough");
  let behind = 1;
  while (catchUp(share, behind) >= SETTLED) behind += 1;
  return behind;
}

/** How many of a hexadecimal number's bits differ from another's. */
function differing(one: string, other: string): number {
  return [...one].reduce((sum, digit, k) => {
    const both = parseInt(digit, 16) ^ parseInt(other[k], 16);
    return sum + (both & 1) + ((both >> 1) & 1) + ((both >> 2) & 1) + (both >> 3);
  }, 0);
}

/** What the page says beside the chain; `chains` are the setup's `stages`. */
export function figures({ bits, altered, share, behind }: Setup, chains: readonly Block[][]): BlockchainFigures {
  if (!(share >= LEAST_SHARE && share <= MOST_SHARE)) {
    throw new Error(`the forger's share here is ${LEAST_SHARE} to ${MOST_SHARE}`);
  }
  if (!(behind >= 0 && behind <= MOST_BEHIND)) {
    throw new Error(`the others have found 0 to ${MOST_BEHIND} blocks here`);
  }
  const at = altered - 1;
  return {
    tries_mean: 2 ** bits,
    to_remake: altered > 0 ? ENTRIES.length + 1 - altered : 0,
    tries_forged: altered > 0 ? chains[chains.length - 1].slice(at).reduce((sum, { nonce }) => sum + nonce + 1, 0) : 0,
    bits_turned: altered > 0 ? differing(chains[0][at].own, chains[1][at].own) : 0,
    chance: catchUp(share, behind),
  };
}
