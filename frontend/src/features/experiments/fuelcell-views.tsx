/**
 * The drawings of power from hydrogen: `CellView` (the cell cut open, the lamp on
 * the wire over it), `CurveChart` (voltage and power over the current, and where the
 * hydrogen's energy goes), `SplitView` (a flame against the cell) and `WaysView` (what
 * is left from the power station to the wheel).
 *
 * Apart from `fuelcell-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `fuelcell-sections.tsx` the text
 * below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/fuelcell.ts`); how fast the molecules drift is the picture's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { THERMO_V } from "./simulate/electrolysis";
import {
  BATTERY_WAY,
  BEST_SHARE,
  HYDROGEN_WAY,
  LEAST_A,
  MEASURED,
  volts,
  way,
  type FuelcellFigures,
  type Setup,
  type Step,
} from "./simulate/fuelcell";
import { STAGE, VIEW_FRAME } from "./stage";

const HYDROGEN_HUE = 1;
const OXYGEN_HUE = 2;
const HEAT_HUE = 3;
const SKIN_HUE = 4;
const SUPPLY_HUE = 5;
/** The lit bulb's yellow, as the lemon battery's. */
const LIGHT = "#fbbf24";
/** What a mole of hydrogen gives up in all, kJ. */
const WHOLE_KJ = 286;
/** Letters over a line or a bar: a rim in the frame's own colour. */
const RIM = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" } as const;

// ── the cell ─────────────────────────────────────────────────────────────────

/** The scene in its own units: the chambers' ends, the platinum's, the skin between, the lamp on its wire. */
const SCENE = { width: 480, height: 300, left: 40, right: 440, top: 104, foot: 264, wireY: 44, lamp: 17 };
const FACES = { left: 170, right: 294, thick: 16 };
const [ANODE, CATHODE] = [FACES.left + FACES.thick / 2, FACES.right + FACES.thick / 2];
const MIDDLE = (ANODE + CATHODE) / 2;
/** Four molecules on their way, a quarter of the round apart, each on a row of its own. */
const ROWS = [140, 172, 204, 236] as const;
/** The parts of a molecule's round: to the platinum, across, and off as water. */
const SPLITS_AT = 0.3;
const JOINS_AT = 0.65;

const between = (from: number, to: number, part: number) => from + (to - from) * Math.min(1, Math.max(0, part));

/** Where an electron stands `part` of the way round by the lamp. */
function onWire(part: number): readonly [number, number] {
  const up = SCENE.top - SCENE.wireY;
  const over = CATHODE - ANODE;
  const gone = part * (2 * up + over);
  if (gone < up) return [ANODE, SCENE.top - gone];
  if (gone < up + over) return [ANODE + gone - up, SCENE.wireY];
  return [CATHODE, SCENE.wireY + gone - up - over];
}

/** One molecule of hydrogen, its two nuclei through the skin, its two electrons round by the lamp, the atom of oxygen
 *  that waits for them, and the water; `at` runs from 0 to 1. */
function Molecule({ y, at }: { y: number; at: number }) {
  const hue = useChartHue();
  const [hydrogen, oxygen] = [hue(HYDROGEN_HUE), hue(OXYGEN_HUE)];
  if (at < SPLITS_AT) {
    const x = between(SCENE.left + 14, FACES.left - 12, at / SPLITS_AT);
    return (
      <g fill={hydrogen} stroke="currentColor">
        <circle cx={x - 5} cy={y} r={6} />
        <circle cx={x + 5} cy={y} r={6} />
      </g>
    );
  }
  if (at < JOINS_AT) {
    const part = (at - SPLITS_AT) / (JOINS_AT - SPLITS_AT);
    const x = between(ANODE, CATHODE, part);
    return (
      <g stroke="currentColor">
        <circle cx={between(SCENE.right - 14, FACES.right + FACES.thick + 12, part)} cy={y} r={9} fill={oxygen} />
        {[-7, 7].map((off) => (
          <circle key={off} cx={x} cy={y + off} r={5} fill={hydrogen} />
        ))}
        {[0, 0.07].map((behind) => {
          const [ex, ey] = onWire(Math.max(0, part * 1.07 - behind));
          return <circle key={behind} cx={ex} cy={ey} r={4.5} className="fill-surface" strokeWidth={1.6} />;
        })}
      </g>
    );
  }
  const x = between(FACES.right + FACES.thick + 14, SCENE.right - 14, (at - JOINS_AT) / (1 - JOINS_AT));
  return (
    <g stroke="currentColor">
      <circle cx={x} cy={y} r={9} fill={oxygen} />
      <circle cx={x - 7} cy={y - 8} r={5} fill={hydrogen} />
      <circle cx={x + 7} cy={y - 8} r={5} fill={hydrogen} />
    </g>
  );
}

/** The wire from face to face and the bulb on it, as bright as the power is near its most. */
function Lamp({ bright }: { bright: number }) {
  const { top, wireY: y, lamp: r } = SCENE;
  const slant = r * Math.SQRT1_2;
  return (
    <g>
      <path d={`M${ANODE},${top} V${y} H${CATHODE} V${top}`} fill="none" stroke="currentColor" strokeWidth={3} />
      {bright > 0 && <circle cx={MIDDLE} cy={y} r={r * 1.9} fill={LIGHT} fillOpacity={0.45 * bright} />}
      <circle cx={MIDDLE} cy={y} r={r} className="fill-surface" />
      <circle cx={MIDDLE} cy={y} r={r} fill={LIGHT} fillOpacity={0.85 * bright} />
      <circle cx={MIDDLE} cy={y} r={r} fill="none" stroke="currentColor" strokeWidth={2} />
      <path
        d={`M${MIDDLE - slant},${y - slant} L${MIDDLE + slant},${y + slant} M${MIDDLE - slant},${y + slant} L${MIDDLE + slant},${y - slant}`}
        stroke="currentColor"
        strokeWidth={1.6}
      />
    </g>
  );
}

/**
 * The cell cut open: hydrogen on the left, air on the right, between them the skin with
 * platinum on both faces. The nuclei cross the skin, the electrons take the wire by the
 * lamp, and on the right both meet the oxygen and leave as water. `round` counts the
 * molecules' rounds.
 */
export function CellView({ shown, cells, round }: { shown: FuelcellFigures; cells: number; round: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.fuelcell.scene.${key}`, o);
  const { left, right, top, foot } = SCENE;
  const tall = foot - top;
  const reading = `${formatNumber(shown.stack_v, cells > 1 ? 1 : 2, locale)} V · ${formatNumber(shown.current_a, 1, locale)} A`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fuelcell.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={top} width={FACES.left - left} height={tall} fill={hue(HYDROGEN_HUE)} fillOpacity={0.12} />
      <rect
        x={FACES.right + FACES.thick}
        y={top}
        width={right - FACES.right - FACES.thick}
        height={tall}
        fill={hue(OXYGEN_HUE)}
        fillOpacity={0.12}
      />
      <rect
        x={FACES.left + FACES.thick}
        y={top}
        width={FACES.right - FACES.left - FACES.thick}
        height={tall}
        fill={hue(SKIN_HUE)}
        fillOpacity={0.25}
      />
      {[FACES.left, FACES.right].map((x) => (
        <rect key={x} x={x} y={top} width={FACES.thick} height={tall} className="fill-current" fillOpacity={0.45} />
      ))}
      <rect x={left} y={top} width={right - left} height={tall} fill="none" stroke="currentColor" strokeWidth={2} />
      <Lamp bright={Math.min(1, shown.power_w / shown.peak_w)} />
      {ROWS.map((y, k) => (
        <Molecule key={y} y={y} at={(round + k / ROWS.length) % 1} />
      ))}
      <g fontSize={13} className="fill-current">
        <text x={left} y={top - 8}>
          {w("hydrogen")}
        </text>
        <text x={right} y={top - 8} textAnchor="end">
          {w("air")}
        </text>
        <text x={MIDDLE} y={86} textAnchor="middle">
          {reading}
        </text>
        <text x={ANODE - 10} y={72} textAnchor="end">
          e⁻
        </text>
        <text x={MIDDLE} y={top + 18} textAnchor="middle">
          H⁺
        </text>
        <text x={MIDDLE} y={foot + 19} textAnchor="middle">
          {w("skin")}
        </text>
        <text x={right} y={foot + 19} textAnchor="end">
          {w("water")}
        </text>
        {cells > 1 && (
          <text x={left} y={foot + 19}>
            {w("stack", { cells: formatNumber(cells, 0, locale) })}
          </text>
        )}
      </g>
    </svg>
  );
}

// ── the curve ────────────────────────────────────────────────────────────────

/** The chart in its own units; its voltage ends a little over the hydrogen's whole energy. */
const CHART = { width: 440, height: 314, left: 40, right: 424, top: 22, base: 200, most: 1.55 };
const POINTS = 90;
/** The steps between the current's ticks, A, and how many ticks fit. */
const TICKS = [1, 2, 5, 10, 20] as const;
const MOST_TICKS = 8;

const heightOf = (v: number) => CHART.base - (v / CHART.most) * (CHART.base - CHART.top);

/** The words under the chart, two a line: a patch of colour, the dashes or the dot, and what it is. */
function Key({ entries }: { entries: { key: string; fill?: string; faint?: boolean; mark?: "dash" | "dot" }[] }) {
  const { t } = useTranslation();
  return (
    <g fontSize={11} className="fill-current">
      {entries.map(({ key, fill, faint, mark }, k) => {
        const x = 12 + (k % 2) * 212;
        const y = 240 + Math.floor(k / 2) * 18;
        return (
          <g key={key}>
            {fill && <rect x={x} y={y} width={11} height={11} fill={fill} fillOpacity={faint ? 0.3 : 1} />}
            {mark === "dash" && (
              <line x1={x - 2} x2={x + 13} y1={y + 6} y2={y + 6} stroke="currentColor" strokeDasharray="4 3" />
            )}
            {mark === "dot" && <circle cx={x + 6} cy={y + 6} r={3} fill="none" stroke="currentColor" />}
            <text x={x + 18} y={y + 10}>
              {t(`experiments.fuelcell.chart.${key}`)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Where the hydrogen's energy goes at the current that flows: a pile of volts from the lamp's up to the whole. */
function Pile({ shown, x }: { shown: FuelcellFigures; x: number }) {
  const hue = useChartHue();
  const lost = [shown.supply_v, shown.skin_v, shown.reaction_v];
  const parts = [
    { key: "lamp", from: 0, to: shown.volts, fill: hue(HYDROGEN_HUE), faint: false },
    ...[SUPPLY_HUE, SKIN_HUE, HEAT_HUE].map((colour, k) => {
      const from = shown.volts + lost.slice(0, k).reduce((sum, v) => sum + v, 0);
      return {
        key: String(colour),
        from,
        to: Math.min(from + lost[k], shown.ideal_v),
        fill: hue(colour),
        faint: false,
      };
    }),
    { key: "always", from: shown.ideal_v, to: THERMO_V, fill: "currentColor", faint: true },
  ];
  return (
    <g>
      {parts.map(({ key, from, to, fill, faint }) => (
        <rect
          key={key}
          x={x - 6}
          width={12}
          y={heightOf(to)}
          height={Math.max(0, heightOf(from) - heightOf(to))}
          fill={fill}
          fillOpacity={faint ? 0.3 : 1}
        />
      ))}
      <rect
        x={x - 6}
        width={12}
        y={heightOf(THERMO_V)}
        height={CHART.base - heightOf(THERMO_V)}
        fill="none"
        stroke="currentColor"
      />
    </g>
  );
}

/**
 * One cell's voltage over its current, and dashed its power, drawn to its own peak; the
 * readings on the real cell as rings; and at the current that flows the pile that says
 * where each electron's share of the hydrogen's energy goes.
 */
export function CurveChart({ setup, shown }: { setup: Setup; shown: FuelcellFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.fuelcell.chart.${key}`, o);
  const { left, right, base, top } = CHART;
  const span = shown.most_a * 1.05;
  const x = (a: number) => left + (a / span) * (right - left);
  const currents = Array.from({ length: POINTS + 1 }, (_, k) => LEAST_A + (k / POINTS) * (shown.most_a - LEAST_A));
  const line = (value: (a: number) => number) =>
    currents.map((a) => `${x(a).toFixed(1)},${heightOf(Math.max(0, value(a))).toFixed(1)}`).join(" ");
  const cellPeak = shown.peak_w / setup.cells;
  const step = TICKS.find((s) => span / s <= MOST_TICKS) ?? TICKS[TICKS.length - 1];
  const ticks = Array.from({ length: Math.floor(span / step) + 1 }, (_, k) => k * step);
  const here = Math.min(right - 6, Math.max(left + 6, x(shown.current_a)));
  // The two levels' words stand on the side the pile leaves free.
  const [words, anchor] = here > (left + right) / 2 ? ([left + 6, "start"] as const) : ([right, "end"] as const);
  const v = (value: number) => formatNumber(value, 2, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.fuelcell.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[shown.ideal_v, THERMO_V].map((level) => (
        <line
          key={level}
          x1={left}
          x2={right}
          y1={heightOf(level)}
          y2={heightOf(level)}
          stroke="currentColor"
          strokeOpacity={0.5}
        />
      ))}
      <polyline
        points={line((a) => (a * volts(setup, a)) / cellPeak)}
        fill="none"
        stroke="currentColor"
        strokeDasharray="4 3"
        strokeWidth={1.6}
      />
      <polyline points={line((a) => volts(setup, a))} fill="none" stroke={hue(HYDROGEN_HUE)} strokeWidth={2.6} />
      {MEASURED.filter(([, a]) => a <= span).map(([level, a]) => (
        <circle key={level} cx={x(a)} cy={heightOf(level)} r={3} fill="none" stroke="currentColor" />
      ))}
      <Pile shown={shown} x={here} />
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        <text x={4} y={12}>
          {c("up")}
        </text>
        <text x={right} y={base + 28} textAnchor="end">
          {c("along")}
        </text>
        {[0, 0.4, 0.8, 1.2].map((level) => (
          <text key={level} x={left - 5} y={heightOf(level) + 4} textAnchor="end">
            {formatNumber(level, 1, locale)}
          </text>
        ))}
        {ticks.map((a) => (
          <text key={a} x={x(a)} y={base + 14} textAnchor="middle">
            {formatNumber(a, 0, locale)}
          </text>
        ))}
        <g textAnchor={anchor} {...RIM}>
          <text x={words} y={heightOf(shown.ideal_v) - 4}>
            {c("ideal", { v: v(shown.ideal_v) })}
          </text>
          <text x={words} y={heightOf(THERMO_V) - 4}>
            {c("whole", { v: v(THERMO_V) })}
          </text>
        </g>
        <text x={x(shown.peak_a) - 10} y={heightOf(1) - 5} textAnchor="end" {...RIM}>
          {`${formatNumber(cellPeak, 1, locale)} W`}
        </text>
      </g>
      <Key
        entries={[
          { key: "lamp", fill: hue(HYDROGEN_HUE) },
          { key: "reaction", fill: hue(HEAT_HUE) },
          { key: "skin", fill: hue(SKIN_HUE) },
          { key: "supply", fill: hue(SUPPLY_HUE) },
          { key: "always", fill: "currentColor", faint: true },
          { key: "power", mark: "dash" },
          { key: "measured", mark: "dot" },
        ]}
      />
    </svg>
  );
}

// ── the trick ────────────────────────────────────────────────────────────────

const SPLIT = { width: 400, height: 178, left: 12, right: 388, bar: 22, first: 26, apart: 46 };

/** The same mole of hydrogen three times: in a flame, in a cell without a loss, and in the measured one. */
export function SplitView({ share }: { share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.fuelcell.split.${key}`, o);
  const { left, right, bar, first, apart } = SPLIT;
  const kj = (value: number) => formatNumber(value, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${SPLIT.width} ${SPLIT.height}`}
      role="img"
      aria-label={t("experiments.fuelcell.view_split")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[
        { key: "flame", part: 0 },
        { key: "best", part: BEST_SHARE },
        { key: "cell", part: share },
      ].map(({ key, part }, k) => {
        const y = first + k * apart;
        const middle = left + part * (right - left);
        return (
          <g key={key}>
            <g fontSize={12} className="fill-current">
              <text x={left} y={y - 6}>
                {w(key)}
              </text>
              <text x={right} y={y - 6} textAnchor="end">
                {w("parts", { work: kj(WHOLE_KJ * part), heat: kj(WHOLE_KJ * (1 - part)) })}
              </text>
            </g>
            <rect x={left} y={y} width={middle - left} height={bar} fill={hue(HYDROGEN_HUE)} />
            <rect x={middle} y={y} width={right - middle} height={bar} fill={hue(HEAT_HUE)} />
          </g>
        );
      })}
      {[
        { key: "work", x: left, fill: HYDROGEN_HUE },
        { key: "heat", x: left + 190, fill: HEAT_HUE },
      ].map(({ key, x, fill }) => (
        <g key={key}>
          <rect x={x} y={SPLIT.height - 20} width={12} height={12} fill={hue(fill)} />
          <text x={x + 18} y={SPLIT.height - 10} fontSize={12} className="fill-current">
            {w(key)}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ── from the power station to the wheel ──────────────────────────────────────

const WAYS = { width: 400, height: 262, names: 12, bars: 176, whole: 176, row: 17, bar: 11 };

function Way({ name, steps, top, hue }: { name: string; steps: readonly Step[]; top: number; hue: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useChartHue();
  const w = (key: string) => t(`experiments.fuelcell.ways.${key}`);
  const { names, bars, whole, row, bar } = WAYS;
  return (
    <g fontSize={11} className="fill-current">
      <text x={names} y={top} fontSize={12} fontWeight={600}>
        {w(name)}
      </text>
      {way(steps).map((left, k) => {
        const y = top + 7 + k * row;
        return (
          <g key={k === 0 ? "start" : steps[k - 1][0]}>
            <text x={names} y={y + 10}>
              {w(k === 0 ? "start" : steps[k - 1][0])}
            </text>
            <rect x={bars} y={y} width={left * whole} height={bar} fill={colour(hue)} />
            <text x={bars + left * whole + 5} y={y + 10}>
              {`${formatNumber(100 * left, 0, locale)} %`}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** What is left of a power station's current after each step, through hydrogen and through a battery. */
export function WaysView() {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${WAYS.width} ${WAYS.height}`}
      role="img"
      aria-label={t("experiments.fuelcell.view_ways")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Way name="by_hydrogen" steps={HYDROGEN_WAY} top={18} hue={HYDROGEN_HUE} />
      <Way name="by_battery" steps={BATTERY_WAY} top={146} hue={OXYGEN_HUE} />
    </svg>
  );
}
