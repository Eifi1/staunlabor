/**
 * Better, and yet worse, in the browser: a line-for-line port of `backend/staunlabor/domain/experiments/simpson_paradox.py`:
 * two sides with easy and hard cases, each kind compared, both put together, and Berkeley's six departments. Held to the
 * engine by `simulate.test.ts`.
 *
 * Why here: the drawings follow the sliders. Weighted means, no time loop. A change to the model is made in Python first.
 */

export const RATES: readonly [number, number] = [0, 100];
export const SHARES: readonly [number, number] = [1, 99];
const SAME = 1e-9;

/** The engine's `Mix`: rates and shares of hard cases, per cent. */
export interface Mix {
  easy_a: number;
  hard_a: number;
  share_a: number;
  easy_b: number;
  hard_b: number;
  share_b: number;
}

/** The engine's `EXAMPLES`. */
export const EXAMPLES: Readonly<Record<"stones" | "berkeley" | "baseball", Mix>> = {
  stones: { easy_a: 93.103, hard_a: 73.004, share_a: 75.143, easy_b: 86.667, hard_b: 68.75, share_b: 22.857 },
  berkeley: { easy_a: 79.699, hard_a: 26.498, share_a: 92.752, easy_b: 62.455, hard_b: 25.498, share_b: 48.532 },
  baseball: { easy_a: 32.143, hard_a: 25.304, share_a: 74.592, easy_b: 31.443, hard_b: 25, share_b: 7.619 },
};

/** Department, men applied and admitted, women applied and admitted. */
const DEPARTMENTS: readonly (readonly [string, number, number, number, number])[] = [
  ["A", 825, 512, 108, 89],
  ["B", 560, 353, 25, 17],
  ["C", 325, 120, 593, 202],
  ["D", 417, 138, 375, 131],
  ["E", 191, 53, 393, 94],
  ["F", 373, 22, 341, 24],
];

/** The engine's `Outcome`; who is ahead: 1 for A, -1 for B, 0 for neither. */
export interface Outcome {
  total_a: number;
  total_b: number;
  same_a: number;
  same_b: number;
  level_share: number | null;
  easy: number;
  hard: number;
  all: number;
  verdict: "reversed" | "level" | "agree" | "split";
}

/** The engine's `Admissions`, per cent. */
export interface Admissions {
  departments: { name: string; men: number; women: number; men_share: number; women_share: number }[];
  men: number;
  women: number;
  same_men: number;
  same_women: number;
}

/** The engine's `Mix.__post_init__`: the same bounds, the same refusal. */
function checkMix(mix: Mix): void {
  for (const name of Object.keys(EXAMPLES.stones) as (keyof Mix)[]) {
    const [low, high] = name.startsWith("share") ? SHARES : RATES;
    if (!(Number.isFinite(mix[name]) && low <= mix[name] && mix[name] <= high)) {
      throw new Error(`${name} is ${low} to ${high} per cent`);
    }
  }
}

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

function weighted(rates: readonly number[], weights: readonly number[]): number {
  return sum(rates.map((rate, i) => rate * weights[i])) / sum(weights);
}

function ahead(a: number, b: number): number {
  if (Math.abs(a - b) <= SAME) return 0;
  return a > b ? 1 : -1;
}

function levelShare(mix: Mix, totalA: number): number | null {
  const fall = mix.easy_b - mix.hard_b;
  if (Math.abs(fall) <= SAME) return null;
  const share = (100 * (mix.easy_b - totalA)) / fall;
  return share >= 0 && share <= 100 ? share : null;
}

function verdictOf(easy: number, hard: number, whole: number): Outcome["verdict"] {
  if (easy === 0 || easy !== hard) return "split";
  if (whole === easy) return "agree";
  return whole === 0 ? "level" : "reversed";
}

/** Both sides put together, compared kind by kind, altogether and with the same mix. */
export function outcome(mix: Mix): Outcome {
  checkMix(mix);
  const [a, b] = [
    [mix.easy_a, mix.hard_a],
    [mix.easy_b, mix.hard_b],
  ];
  const total_a = weighted(a, [100 - mix.share_a, mix.share_a]);
  const total_b = weighted(b, [100 - mix.share_b, mix.share_b]);
  const common = (mix.share_a + mix.share_b) / 2;
  const [easy, hard, all] = [ahead(a[0], b[0]), ahead(a[1], b[1]), ahead(total_a, total_b)];
  return {
    total_a,
    total_b,
    same_a: weighted(a, [100 - common, common]),
    same_b: weighted(b, [100 - common, common]),
    level_share: levelShare(mix, total_a),
    easy,
    hard,
    all,
    verdict: verdictOf(easy, hard, all),
  };
}

/** Berkeley's six departments, all together, and with the same spread over the departments for both sexes. */
export function admissions(): Admissions {
  const men = DEPARTMENTS.map((row) => row[1]);
  const women = DEPARTMENTS.map((row) => row[3]);
  const menRates = DEPARTMENTS.map((row) => (100 * row[2]) / row[1]);
  const womenRates = DEPARTMENTS.map((row) => (100 * row[4]) / row[3]);
  const everyone = men.map((count, i) => count + women[i]);
  return {
    departments: DEPARTMENTS.map(([name], i) => ({
      name,
      men: menRates[i],
      women: womenRates[i],
      men_share: (100 * men[i]) / sum(men),
      women_share: (100 * women[i]) / sum(women),
    })),
    men: weighted(menRates, men),
    women: weighted(womenRates, women),
    same_men: weighted(menRates, everyone),
    same_women: weighted(womenRates, everyone),
  };
}
