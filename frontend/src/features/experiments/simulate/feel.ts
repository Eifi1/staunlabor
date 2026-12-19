/**
 * Feeling a current, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/feel_current.py` — the resistance
 * between two fingertips, the band of currents the knob's voltage drives
 * through it, each group's thresholds and the voltages where its first may
 * feel it and every one does, and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the reader turns the knob and switches the skin and the current,
 * and the meter, the chart and the words follow at once. Closed forms, no time
 * loop. Not ported: Biegelmeier's fingertips beyond the knob, which only the
 * page's text quotes. A change to the model is made in Python first.
 */

export const KNOB_V = 25.0;
export const INSIDE_OHM = 300.0;
/** The standard's lines for AC 15 to 100 Hz, mA: hardly perceived up to, and the let-go threshold. */
export const IEC_LINES_MA: readonly [number, number] = [0.5, 5.0];

export type Skin = "dry" | "wet";
export type Kind = "ac" | "dc";
export const SKINS: readonly Skin[] = ["dry", "wet"];
export const KINDS: readonly Kind[] = ["ac", "dc"];

/** Lee's "wire touched by finger": one contact, its least and its most, ohms. */
export const TIP_OHM: Record<Skin, readonly [number, number]> = {
  dry: [40_000.0, 1_000_000.0],
  wet: [4_000.0, 15_000.0],
};

/** The engine's `Group`: people measured together, their thresholds in mA. */
export interface Group {
  key: string;
  low_ma: number;
  mean_ma: number;
  high_ma: number;
  count: number;
}

/** Carter and Coulter's direct current (Turner, Table 1): the age groups'
 *  subjects and mean thresholds, mA. */
const CARTER_DC: readonly (readonly [number, number])[] = [
  [13, 0.252],
  [21, 0.304],
  [11, 0.36],
  [8, 0.346],
  [4, 0.331],
  [2, 0.157],
];

/** The engine's `_carter_groups`: the age groups' least and greatest mean, and
 *  the subjects' mean weighted by the groups' sizes. */
function carterGroup(): Group {
  const means = CARTER_DC.map(([, m]) => m);
  const count = CARTER_DC.reduce((s, [n]) => s + n, 0);
  const mean = CARTER_DC.reduce((s, [n, m]) => s + n * m, 0) / count;
  return { key: "ages", low_ma: Math.min(...means), mean_ma: mean, high_ma: Math.max(...means), count };
}

/** The fingertip's thresholds: AC Thompson's tap (women, men), DC Carter and Coulter. */
export const THRESHOLDS: Record<Kind, readonly Group[]> = {
  ac: [
    { key: "women", low_ma: 0.2, mean_ma: 0.27, high_ma: 0.4, count: 28 },
    { key: "men", low_ma: 0.2, mean_ma: 0.4, high_ma: 0.8, count: 42 },
  ],
  dc: [carterGroup()],
};

/** The engine's `Touch`: the knob's voltage, the skin, the current. */
export interface Touch {
  volts: number;
  skin: Skin;
  kind: Kind;
}

export interface GroupFigures {
  key: string;
  low_ma: number;
  mean_ma: number;
  high_ma: number;
  first_v: number;
  all_v: number;
  state: "none" | "some" | "all";
}

/** The engine's `FeelFigures`. */
export interface FeelFigures {
  volts: number;
  low_ma: number;
  high_ma: number;
  groups: GroupFigures[];
  pooled_ma: number;
}

function voltsOk(volts: number): void {
  if (!(Number.isFinite(volts) && volts >= 0 && volts <= KNOB_V)) {
    throw new Error(`the knob gives naught to ${KNOB_V} V`);
  }
}

function skinOk(skin: string): void {
  if (!SKINS.includes(skin as Skin)) throw new Error("the fingers are dry or wet");
}

/** The engine's `Touch.__post_init__`: the same bounds, the same refusals. */
export function checkTouch(t: Touch): void {
  voltsOk(t.volts);
  skinOk(t.skin);
  if (!KINDS.includes(t.kind)) throw new Error("the current is alternating (ac) or direct (dc)");
}

/** `Σ n·Ī / Σ n`: the groups' mean threshold, each weighted by its people. */
export function pooledMa(groups: readonly Group[]): number {
  if (groups.length === 0 || groups.some((g) => g.count <= 0)) {
    throw new Error("a mean needs groups with people in them");
  }
  const people = groups.reduce((s, g) => s + g.count, 0);
  return groups.reduce((s, g) => s + g.count * g.mean_ma, 0) / people;
}

/** `R_i + 2·R_min` and `R_i + 2·R_max`: the least and the most between two fingertips. */
export function resistanceOhm(skin: Skin): [number, number] {
  skinOk(skin);
  const [low, high] = TIP_OHM[skin];
  return [INSIDE_OHM + 2 * low, INSIDE_OHM + 2 * high];
}

/** `U/(R_i + 2·R_max)` to `U/(R_i + 2·R_min)`: the current at the knob's voltage, mA. */
export function currentMa(volts: number, skin: Skin): [number, number] {
  voltsOk(volts);
  const [least, most] = resistanceOhm(skin);
  return [(1000 * volts) / most, (1000 * volts) / least];
}

/** `U = I·R`: the voltage that drives `thresholdMa` through `resistance` ohms. */
export function voltsToFeel(thresholdMa: number, resistance: number): number {
  const ok = (x: number) => Number.isFinite(x) && x > 0;
  if (!(ok(thresholdMa) && ok(resistance))) throw new Error("a threshold and a resistance are more than naught");
  return (thresholdMa / 1000) * resistance;
}

/** Where `group` feels a current through two fingertips of `skin`. */
function groupFigures(group: Group, skin: Skin, volts: number): GroupFigures {
  const [least, most] = resistanceOhm(skin);
  const first = voltsToFeel(group.low_ma, least);
  const every = voltsToFeel(group.high_ma, most);
  const state = volts >= every ? "all" : volts >= first ? "some" : "none";
  const { key, low_ma, mean_ma, high_ma } = group;
  return { key, low_ma, mean_ma, high_ma, first_v: first, all_v: every, state };
}

/** The page's numbers for `t`: the current's band and who feels it. The
 *  standard's lines (`IEC_LINES_MA`) hold for alternating current only. */
export function figures(t: Touch): FeelFigures {
  checkTouch(t);
  const [low, high] = currentMa(t.volts, t.skin);
  return {
    volts: t.volts,
    low_ma: low,
    high_ma: high,
    groups: THRESHOLDS[t.kind].map((g) => groupFigures(g, t.skin, t.volts)),
    pooled_ma: pooledMa(THRESHOLDS[t.kind]),
  };
}
