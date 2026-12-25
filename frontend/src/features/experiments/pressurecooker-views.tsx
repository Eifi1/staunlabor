/**
 * The drawings of the page of "Hotter than boiling": `PotsView`, `TimeChart`, `PieceChart`.
 *
 * `pressurecooker-page.tsx` holds the state and the play, `pressurecooker-sections.tsx` the text below it. Every number
 * drawn is the port's (`simulate/pressurecooker.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { heatColour } from "./egg-views";
import {
  BAR_PA,
  DONE,
  figures,
  insideC,
  LEAST_EDGE_CM,
  MOST_BAR,
  MOST_EDGE_CM,
  PLACE,
  softened,
  START_C,
  type Cooker,
  type CookerFigures,
  type PotFigures,
} from "./simulate/pressurecooker";
import { STAGE, VIEW_FRAME } from "./stage";

const LOCKED_HUE = 4;
const OPEN_HUE = 2;

/** The hottest water the sliders reach, °C, rounded up: the colours' upper end. */
const HOT_C = 125;
/** The kitchen egg's scale of heat, stretched from its boil to this page's. */
const colourOf = (c: number) => heatColour((100 * (c - START_C)) / (HOT_C - START_C));

// ── the two pots ─────────────────────────────────────────────────────────────

/** The scene in its own units: each pot's middle, half its width, the pot from rim to floor, the water's top, the
 *  cube's middle, the bar under the pot. */
const SCENE = { width: 560, height: 290, open: 140, locked: 420, half: 100, rim: 92, floor: 226, water: 104, cy: 164 };
const BAR = { half: 90, top: 242, height: 12 };
/** Half the cut's cells along each edge, and each one's middle as a share of the way to the face. */
const CELLS = 5;
const CELL_PLACES = Array.from({ length: CELLS }, (_, k) => (k + 0.5) / CELLS);
/** The cut's side on the page: larger for a larger cube, but not to scale. */
const sideOf = (edgeCm: number) => 36 + 15 * edgeCm;

/** The cube cut through its middle: each cell in the colour of its warmth, and a ring where the whole cube is judged. */
function Cut({ cx, edge, water, minute }: { cx: number; edge: number; water: number; minute: number }) {
  const side = sideOf(edge);
  const cell = side / (2 * CELLS);
  const left = cx - side / 2;
  const top = SCENE.cy - side / 2;
  const cells = CELL_PLACES.flatMap((x, i) =>
    CELL_PLACES.flatMap((y, j) => {
      const fill = colourOf(insideC(edge, water, minute, x, y));
      return [CELLS + i, CELLS - 1 - i].flatMap((col) =>
        [CELLS + j, CELLS - 1 - j].map((row) => (
          <rect
            key={`${col}-${row}`}
            x={left + col * cell}
            y={top + row * cell}
            width={cell + 0.3}
            height={cell + 0.3}
            fill={fill}
          />
        )),
      );
    }),
  );
  return (
    <g>
      {cells}
      <rect x={left} y={top} width={side} height={side} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <circle cx={cx + (PLACE * side) / 2} cy={SCENE.cy} r={4} fill="none" stroke="#000" strokeWidth={3} />
      <circle cx={cx + (PLACE * side) / 2} cy={SCENE.cy} r={4} fill="none" stroke="#fff" strokeWidth={1.5} />
    </g>
  );
}

/** Steam: rising freely from the open pot, or let out to both sides under the lifted weight. */
function Steam({ cx, locked }: { cx: number; locked: boolean }) {
  const path = locked
    ? `M${cx - 16},80 q-12,2 -18,-8 q-6,-8 -18,-4 M${cx + 16},80 q12,2 18,-8 q6,-8 18,-4`
    : [-50, 0, 50].map((dx) => `M${cx + dx},88 q-8,-9 0,-18 q8,-9 0,-18`).join(" ");
  return <path d={path} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} strokeLinecap="round" />;
}

/** The locked lid with its valve: a weight on an opening. */
function Lid({ cx }: { cx: number }) {
  const { half, rim } = SCENE;
  return (
    <g className="fill-current">
      <rect x={cx - half - 6} y={rim - 6} width={2 * half + 12} height={9} rx={3} />
      <rect x={cx - 4} y={rim - 14} width={8} height={9} />
      <rect x={cx - 12} y={rim - 28} width={24} height={14} rx={3} />
    </g>
  );
}

/** How far the softening has got, with the mark at which the cubes count as done. */
function SoftBar({ cx, share, done, hue }: { cx: number; share: number; done: boolean; hue: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const x = cx - BAR.half;
  const mark = x + 2 * BAR.half * DONE;
  return (
    <g>
      <rect
        x={x}
        y={BAR.top}
        width={2 * BAR.half}
        height={BAR.height}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
      />
      <rect x={x} y={BAR.top} width={2 * BAR.half * share} height={BAR.height} fill={hue} />
      <line x1={mark} y1={BAR.top - 4} x2={mark} y2={BAR.top + BAR.height + 4} stroke="currentColor" strokeWidth={2} />
      <text x={cx} y={276} fontSize={13} textAnchor="middle" className="fill-current">
        {t(`experiments.pressurecooker.pots.${done ? "done" : "soft"}`, {
          share: formatNumber(100 * share, 0, locale),
        })}
      </text>
    </g>
  );
}

function Pot({ cooker, pot, minute, locked }: { cooker: Cooker; pot: PotFigures; minute: number; locked: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const cx = locked ? SCENE.locked : SCENE.open;
  const { half, rim, floor, water } = SCENE;
  const [left, right] = [cx - half, cx + half];
  const reading = `${formatNumber(pot.water_c, 1, locale)} °C · ${formatNumber(pot.pressure_pa / BAR_PA, 2, locale)} bar`;
  return (
    <g>
      <text x={cx} y={18} fontSize={14} fontWeight={700} textAnchor="middle" className="fill-current">
        {t(`experiments.pressurecooker.pots.${locked ? "locked" : "open"}`)}
      </text>
      <text x={cx} y={38} fontSize={13} textAnchor="middle" className="fill-current">
        {reading}
      </text>
      <rect x={left} y={water} width={2 * half} height={floor - water} fill={hue(OPEN_HUE)} fillOpacity={0.15} />
      <path
        d={`M${left},${rim} V${floor} H${right} V${rim} M${left},118 h-12 M${right},118 h12`}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        strokeLinejoin="round"
      />
      {(!locked || cooker.valve_bar > 0) && <Steam cx={cx} locked={locked} />}
      {locked && <Lid cx={cx} />}
      <Cut cx={cx} edge={cooker.edge_cm} water={pot.water_c} minute={minute} />
      <SoftBar
        cx={cx}
        share={softened(cooker.edge_cm, pot.water_c, minute)}
        done={minute >= pot.done_min}
        hue={hue(locked ? LOCKED_HUE : OPEN_HUE)}
      />
    </g>
  );
}

/** Both pots after `minute` minutes: the water's warmth and pressure, a cube cut through, and how soft it is. */
export function PotsView({ cooker, shown, minute }: { cooker: Cooker; shown: CookerFigures; minute: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const middle = SCENE.width / 2;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.pressurecooker.view_pots")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <linearGradient id="pressurecooker-heat" x1={0} y1={1} x2={0} y2={0}>
          {[0, 0.25, 0.5, 0.75, 1].map((u) => (
            <stop key={u} offset={u} stopColor={colourOf(START_C + u * (HOT_C - START_C))} />
          ))}
        </linearGradient>
      </defs>
      <Pot cooker={cooker} pot={shown.open} minute={minute} locked={false} />
      <Pot cooker={cooker} pot={shown.locked} minute={minute} locked />
      <rect x={middle - 6} y={SCENE.water} width={12} height={120} fill="url(#pressurecooker-heat)" />
      <g fontSize={11} textAnchor="middle" className="fill-current">
        <text x={middle} y={SCENE.water - 6}>{`${HOT_C} °C`}</text>
        <text x={middle} y={SCENE.water + 134}>{`${START_C} °C`}</text>
      </g>
      <text x={middle} y={276} fontSize={15} fontWeight={700} textAnchor="middle" className="fill-current">
        {`${formatNumber(minute, 1, locale)} min`}
      </text>
    </svg>
  );
}

// ── the charts ───────────────────────────────────────────────────────────────

const CHART = { width: 420, height: 226, left: 40, right: 406, top: 28, base: 184 };
const POINTS = 24;
const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

interface Tick {
  at: number;
  text: string;
}

/** A chart's axes, ticks and names: what goes up at the top left, what goes along at the bottom right. */
function Axes({
  across,
  up,
  names,
}: {
  across: readonly Tick[];
  up: readonly Tick[];
  names: { up: string; along: string };
}) {
  const { left, right, top, base } = CHART;
  return (
    <g>
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        {across.map(({ at, text }) => (
          <text key={text} x={at} y={base + 15} textAnchor="middle">
            {text}
          </text>
        ))}
        {up.map(({ at, text }) => (
          <text key={text} x={left - 5} y={at + 4} textAnchor="end">
            {text}
          </text>
        ))}
        <text x={6} y={14}>
          {names.up}
        </text>
        <text x={right} y={CHART.height - 8} textAnchor="end">
          {names.along}
        </text>
      </g>
      <g stroke="currentColor" strokeOpacity={0.2}>
        {up.map(({ at, text }) => (
          <line key={text} x1={left} y1={at} x2={right} y2={at} />
        ))}
      </g>
    </g>
  );
}

/** A round step of which three to six go into `most`. */
const stepFor = (most: number) => [1, 2, 5, 10, 20].find((step) => most / step <= 6) ?? 50;

/** The minutes until the cubes are done over the valve's pressure, for this cube and height: with the heat's way in
 *  (full line), and as if the whole cube were hot at once (dashed); the dot is the valve as it is set. */
export function TimeChart({ cooker, shown }: { cooker: Cooker; shown: CookerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { edge_cm, height_m } = cooker;
  const rows = useMemo(
    () =>
      Array.from({ length: POINTS + 1 }, (_, k) => {
        const valve_bar = (MOST_BAR * k) / POINTS;
        return { valve_bar, pot: figures({ valve_bar, edge_cm, height_m }).locked };
      }),
    [edge_cm, height_m],
  );
  const most = shown.open.done_min * 1.05;
  const x = (bar: number) => CHART.left + 8 + ((CHART.right - CHART.left - 16) * bar) / MOST_BAR;
  const y = (min: number) => CHART.base - ((CHART.base - CHART.top) * min) / most;
  const step = stepFor(most);
  const across = [0, 0.4, 0.8, 1.2].map((bar) => ({ at: x(bar), text: formatNumber(bar, 1, locale) }));
  const up = Array.from({ length: Math.floor(most / step) + 1 }, (_, k) => ({
    at: y(k * step),
    text: formatNumber(k * step, 0, locale),
  }));
  const names = {
    up: t("experiments.pressurecooker.times.up"),
    along: t("experiments.pressurecooker.times.along"),
  };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.pressurecooker.view_times")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes across={across} up={up} names={names} />
      <polyline
        points={line(rows.map((row) => [x(row.valve_bar), y(row.pot.at_once_min)]))}
        fill="none"
        stroke={hue(OPEN_HUE)}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <polyline
        points={line(rows.map((row) => [x(row.valve_bar), y(row.pot.done_min)]))}
        fill="none"
        stroke={hue(LOCKED_HUE)}
        strokeWidth={2.5}
      />
      <circle cx={x(cooker.valve_bar)} cy={y(shown.locked.done_min)} r={5} fill={hue(LOCKED_HUE)} />
    </svg>
  );
}

/** How many times as soon the locked pot is done at the sea with one bar, over the cube's edge, on a logarithmic scale;
 *  dashed, how many times as fast the softening alone runs. */
export function PieceChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: 2 * POINTS + 1 }, (_, k) => {
        const edge_cm = LEAST_EDGE_CM + ((MOST_EDGE_CM - LEAST_EDGE_CM) * k) / (2 * POINTS);
        return { edge_cm, shown: figures({ valve_bar: 1, edge_cm, height_m: 0 }) };
      }),
    [],
  );
  const x = (cm: number) => CHART.left + ((CHART.right - CHART.left) * cm) / MOST_EDGE_CM;
  const y = (times: number) => CHART.base - ((CHART.base - CHART.top) * Math.log(times)) / Math.log(14);
  const across = [0, 1, 2, 3, 4, 5].map((cm) => ({ at: Math.min(x(cm), CHART.right - 4), text: String(cm) }));
  const up = [1, 2, 3, 5, 10].map((times) => ({ at: y(times), text: `${times}×` }));
  const names = {
    up: t("experiments.pressurecooker.pieces.up"),
    along: t("experiments.pressurecooker.pieces.along"),
  };
  const chemistry = rows[0].shown.chemistry;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.pressurecooker.view_pieces")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes across={across} up={up} names={names} />
      <line
        x1={CHART.left}
        y1={y(chemistry)}
        x2={CHART.right}
        y2={y(chemistry)}
        stroke={hue(OPEN_HUE)}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <text x={CHART.right - 4} y={y(chemistry) - 5} fontSize={11} textAnchor="end" className="fill-current">
        {`${formatNumber(chemistry, 1, locale)}×`}
      </text>
      <polyline
        points={line(rows.map((row) => [x(row.edge_cm), y(row.shown.sooner)]))}
        fill="none"
        stroke={hue(LOCKED_HUE)}
        strokeWidth={2.5}
      />
    </svg>
  );
}
