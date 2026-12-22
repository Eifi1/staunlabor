/**
 * The flu in the boarding school, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/epidemic_sir.py` — the SIR model
 * stepped by Runge–Kutta every hundredth of a day from one ill boy in 763, the
 * top placed by a parabola through three steps, the first doubling on the
 * logarithm, the run's samples and a moment between them, the miss against the
 * boys in bed in January 1978, the final-size relation by halving — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the reader moves three sliders while the days run, and every setting
 * is stepped anew, a few thousand steps. A step is additions and multiplications
 * only, so the port lands on the engine's bits. Not ported: the page's start,
 * which comes with the defaults. A change to the model is made in Python first.
 */

export const BOYS = 763;
export const FIRST_ILL = 1.0;
export const COUNTED_ILL = 512;
/** The boys in bed each day from 22 January to 4 February 1978 (days 1 to 14). */
export const IN_BED: readonly number[] = [3, 8, 26, 76, 225, 298, 258, 233, 189, 128, 68, 29, 14, 4];
export const SCHOOL_R0 = 3.77;
export const SCHOOL_DAYS = 2.26;
export const STEP_D = 0.01;
export const SAMPLE_EVERY = 10;
export const END_ILL = 1e-6;
export const SCHOOL_D = 14;
export const MOST_D = 365;
export const OVER_ILL = 0.5;
export const LEAST_R0 = 0.1;
export const MOST_R0 = 20.0;
export const LEAST_DAYS = 0.5;
export const MOST_DAYS = 30.0;
export const HALVINGS = 80;

/** The engine's `Outbreak`: R₀, the days a boy is infectious, the share of the other boys vaccinated. */
export interface Outbreak {
  r0: number;
  days_ill: number;
  vaccinated: number;
}

/** The engine's `Peak`: when most are ill at once, how many, and how many can still catch it then. */
export interface Peak {
  day: number;
  ill: number;
  susceptible: number;
}

/** The engine's `EpidemicRun`. */
export interface EpidemicRun {
  day: number[];
  susceptible: number[];
  ill: number[];
  immune: number[];
  peak: Peak;
  doubled_d: number | null;
  over_d: number | null;
  end_d: number;
  never: number;
}

/** The engine's `Moment`. */
export interface Moment {
  susceptible: number;
  ill: number;
  immune: number;
}

/** The engine's `EpidemicFigures`. */
export interface EpidemicFigures {
  beta_per_day: number;
  gamma_per_day: number;
  susceptible_start: number;
  vaccinated: number;
  start_reproduction: number;
  wave: boolean;
  threshold: number;
  herd_share: number;
  herd_vaccinated: number;
  peak: Peak;
  doubled_d: number | null;
  over_d: number | null;
  never: number;
  caught: number;
  never_share: number;
  caught_share: number;
  bed_rmse: number;
  relation_never_share: number;
}

/** The engine's `Outbreak.__post_init__`. */
function checkOutbreak(o: Outbreak): void {
  if (!(Number.isFinite(o.r0) && LEAST_R0 <= o.r0 && o.r0 <= MOST_R0)) throw new Error("R₀ is 0.1 to 20");
  if (!(Number.isFinite(o.days_ill) && LEAST_DAYS <= o.days_ill && o.days_ill <= MOST_DAYS))
    throw new Error("a boy is infectious for 0.5 to 30 days");
  if (!(Number.isFinite(o.vaccinated) && 0 <= o.vaccinated && o.vaccinated <= 1))
    throw new Error("the vaccinated share is naught to one");
}

/** `β = R₀/D`. */
export function betaPerDay(o: Outbreak): number {
  return o.r0 / o.days_ill;
}

/** `γ = 1/D`. */
export function gammaPerDay(o: Outbreak): number {
  return 1 / o.days_ill;
}

/** `S₀, I₀, R₀`: one boy ill, the others susceptible but the vaccinated. */
export function start(o: Outbreak): [number, number, number] {
  checkOutbreak(o);
  const others = BOYS - FIRST_ILL;
  return [others * (1 - o.vaccinated), FIRST_ILL, others * o.vaccinated];
}

/** `dS/dt = −β·S·I/N`, `dI/dt = β·S·I/N − γ·I`. */
export function slopes(o: Outbreak, s: number, i: number): [number, number] {
  const infections = (betaPerDay(o) * s * i) / BOYS;
  return [-infections, infections - gammaPerDay(o) * i];
}

/** One classical Runge–Kutta step of `h` days over `S` and `I`, each sum as the engine takes it. */
export function advance(o: Outbreak, s: number, i: number, h: number = STEP_D): [number, number] {
  if (!(Number.isFinite(h) && 0 < h && h <= 0.1))
    throw new Error("a step is more than naught and at most a tenth of a day");
  const [a1, b1] = slopes(o, s, i);
  const [a2, b2] = slopes(o, s + (h / 2) * a1, i + (h / 2) * b1);
  const [a3, b3] = slopes(o, s + (h / 2) * a2, i + (h / 2) * b2);
  const [a4, b4] = slopes(o, s + h * a3, i + h * b3);
  return [s + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4), i + (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4)];
}

/** The peak between three steps `(S, I)`, the middle one the `step`-th: the
 *  vertex of the parabola through their `I`, `S` on theirs at that moment. */
function vertex(step: number, before: [number, number], at: [number, number], after: [number, number]): Peak {
  const curve = before[1] - 2 * at[1] + after[1];
  // A flat top (no curvature) is the middle step itself.
  const shift = curve < 0 ? (before[1] - after[1]) / (2 * curve) : 0.0;
  const ill = at[1] - ((before[1] - after[1]) * shift) / 4;
  const s = at[0] + (shift * (after[0] - before[0])) / 2 + (shift ** 2 * (before[0] - 2 * at[0] + after[0])) / 2;
  return { day: (step + shift) * STEP_D, ill, susceptible: s };
}

/** Where `I` passes twice the start between the `step`-th step and the next, on its logarithm. */
function doubled(step: number, before: number, after: number): number {
  return (step + Math.log((2 * FIRST_ILL) / before) / Math.log(after / before)) * STEP_D;
}

/** The outbreak stepped from one ill boy until it is over, not before the school's fortnight, at most a year. */
export function run(o: Outbreak): EpidemicRun {
  let [s, i] = start(o);
  const days = [0.0];
  const sus = [s];
  const ill = [i];
  const imm = [BOYS - s - i];
  let peak: Peak | null = null;
  let twice: number | null = null;
  let over: number | null = null;
  let before: [number, number] | null = null;
  let n = 0;
  const most = Math.round(MOST_D / STEP_D);
  for (;;) {
    const [ns, ni] = advance(o, s, i);
    if (peak === null && ni <= i)
      peak = before === null ? { day: 0.0, ill: i, susceptible: s } : vertex(n, before, [s, i], [ns, ni]);
    if (twice === null && i < 2 * FIRST_ILL && 2 * FIRST_ILL <= ni) twice = doubled(n, i, ni);
    before = [s, i];
    s = ns;
    i = ni;
    n += 1;
    const last = (n * STEP_D >= SCHOOL_D && i < END_ILL) || n >= most;
    if (n % SAMPLE_EVERY === 0 || last) {
      days.push(n * STEP_D);
      sus.push(s);
      ill.push(i);
      imm.push(BOYS - s - i);
    }
    if (over === null && peak !== null && i < OVER_ILL) over = n * STEP_D;
    if (last) break;
  }
  // Still growing after a year: the largest so far.
  if (peak === null) peak = { day: n * STEP_D, ill: i, susceptible: s };
  return {
    day: days,
    susceptible: sus,
    ill,
    immune: imm,
    peak,
    doubled_d: twice,
    over_d: over,
    end_d: n * STEP_D,
    never: s,
  };
}

/** The school `day` days in, straight between the two samples around it; the run's end after it. */
export function moment(r: EpidemicRun, day: number): Moment {
  if (!Number.isFinite(day)) throw new Error("a moment is a finite day");
  if (day <= 0) return { susceptible: r.susceptible[0], ill: r.ill[0], immune: r.immune[0] };
  const end = r.day.length - 1;
  if (day >= r.end_d) return { susceptible: r.susceptible[end], ill: r.ill[end], immune: r.immune[end] };
  const k = Math.min(Math.floor(day / (STEP_D * SAMPLE_EVERY)), r.day.length - 2);
  const w = (day - r.day[k]) / (r.day[k + 1] - r.day[k]);
  const between = (values: number[]) => values[k] + w * (values[k + 1] - values[k]);
  return { susceptible: between(r.susceptible), ill: between(r.ill), immune: between(r.immune) };
}

/** How far `I` lies from the boys in bed on the school's fourteen days: the root of the mean square. */
export function bedRmse(r: EpidemicRun): number {
  let sum = 0;
  IN_BED.forEach((bed, k) => {
    sum += (r.ill[(k + 1) * SAMPLE_EVERY] - bed) ** 2;
  });
  return Math.sqrt(sum / IN_BED.length);
}

/** `s∞ = s₀·e^{−R₀·(1 − s∞ − r₀)}`: the share never ill, the root below the
 *  excess's top, its bracket halved. */
export function finalShare(r0: number, susceptible: number, immune: number): number {
  if (!(Number.isFinite(r0) && r0 > 0)) throw new Error("R₀ is more than naught");
  if (!(susceptible >= 0 && immune >= 0 && susceptible + immune <= 1))
    throw new Error("the shares at the start are naught to one in all");
  if (susceptible === 0) return 0.0;
  const gap = immune - 1;
  const excess = (s: number) => s - susceptible * Math.exp(r0 * (gap + s));
  const top = r0 * susceptible > 1 ? Math.min(susceptible, 1 - immune - Math.log(r0 * susceptible) / r0) : susceptible;
  let lo = 0.0;
  let hi = top;
  for (let k = 0; k < HALVINGS; k++) {
    const mid = (lo + hi) / 2;
    if (excess(mid) < 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The page's numbers for the outbreak `o`; its run, if the caller has it already. */
export function figures(o: Outbreak, r: EpidemicRun = run(o)): EpidemicFigures {
  const [s0, i0, vaccinated] = start(o);
  const caught = s0 + i0 - r.never;
  return {
    beta_per_day: betaPerDay(o),
    gamma_per_day: gammaPerDay(o),
    susceptible_start: s0,
    vaccinated,
    start_reproduction: (o.r0 * s0) / BOYS,
    wave: o.r0 * s0 > BOYS,
    threshold: BOYS / o.r0,
    herd_share: Math.max(0.0, 1 - 1 / o.r0),
    herd_vaccinated: Math.max(0.0, 1 - BOYS / (o.r0 * (BOYS - FIRST_ILL))),
    peak: r.peak,
    doubled_d: r.doubled_d,
    over_d: r.over_d,
    never: r.never,
    caught,
    never_share: r.never / BOYS,
    caught_share: caught / BOYS,
    bed_rmse: bedRmse(r),
    relation_never_share: finalShare(o.r0, s0 / BOYS, vaccinated / BOYS),
  };
}
