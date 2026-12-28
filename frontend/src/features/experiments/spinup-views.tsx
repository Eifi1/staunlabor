/**
 * The drawings of the two discs pressed together: `DiscsView`, `SpeedChart`, `PowerChart`.
 *
 * The page (`spinup-page.tsx`) holds the state and the play, `spinup-sections.tsx` the text below it, and this file the drawings. Each
 * view's own comment says what it shows. Every number drawn is the port's (`simulate/spinup.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { moment, outcome, type Discs, type Moment, type Outcome } from "./simulate/spinup";
import { STAGE, VIEW_FRAME } from "./stage";

const FIRST_HUE = 0;
const SECOND_HUE = 1;
const HEAT_HUE = 3;

/** The scene in its own units: the discs seen from the front at both sides, the two from the side between them, the energy below. */
const SCENE = { width: 560, height: 300, left: 112, right: 448, middle: 280, disc: 122, radius: 72 };
const BAR = { left: 20, width: 520, y: 238, height: 20, words: 284 };
/** Where the bar's three words begin: a small square, then the word. */
const WORDS_X = [20, 195, 350];
/** The gap between the two before they are pressed together. */
const APART = 18;

/** How thick a disc is drawn from the side: heavier is thicker, but not to scale. */
const thickness = (kg: number) => 5 + 10 * Math.sqrt(kg / 2);

/** One disc from the front: a rim, a hub and a painted sector, by which one sees it turn. */
function Face({ x, turns, colour }: { x: number; turns: number; colour: string }) {
  const { disc: y, radius: r } = SCENE;
  // Whole turns are left out, so that the angle stays short.
  const angle = 360 * (turns - Math.floor(turns));
  return (
    <g transform={`rotate(${angle.toFixed(2)} ${x} ${y})`}>
      <circle cx={x} cy={y} r={r} fill={colour} fillOpacity={0.18} stroke={colour} strokeWidth={2.5} />
      <path d={`M${x},${y} V${y - r} A${r},${r} 0 0 1 ${x + r},${y} Z`} fill={colour} fillOpacity={0.75} />
      <circle cx={x} cy={y} r={7} className="fill-current" />
    </g>
  );
}

/** The two from the side, on their axle: apart or touching, the press as an arrow from each side, warm where they rub. */
function Side({ discs, apart, rubbing }: { discs: Discs; apart: number; rubbing: boolean }) {
  const locale = useLocale();
  const hue = useChartHue();
  const { middle, disc: y } = SCENE;
  const half = 48;
  const [first, second] = [thickness(2), thickness(discs.second_kg)];
  const left = middle - apart / 2 - first;
  const right = middle + apart / 2 + second;
  const arrow = (tip: number, from: number) => {
    const back = tip + (from > tip ? 7 : -7);
    return `M${from},${y - 24} H${tip} M${back},${y - 29} L${tip},${y - 24} L${back},${y - 19}`;
  };
  return (
    <g>
      <line x1={204} y1={y} x2={356} y2={y} stroke="currentColor" strokeWidth={4} strokeOpacity={0.5} />
      <rect x={left} y={y - half} width={first} height={2 * half} rx={2} fill={hue(FIRST_HUE)} />
      <rect x={middle + apart / 2} y={y - half} width={second} height={2 * half} rx={2} fill={hue(SECOND_HUE)} />
      {rubbing && (
        <line x1={middle} y1={y - half - 5} x2={middle} y2={y + half + 5} stroke={hue(HEAT_HUE)} strokeWidth={6} />
      )}
      {apart === 0 && (
        <>
          <path
            d={`${arrow(left - 3, left - 32)} ${arrow(right + 3, right + 32)}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
          />
          <text x={middle} y={y - half - 14} fontSize={15} textAnchor="middle" className="fill-current">
            {`${formatNumber(discs.press_n, 0, locale)}\u00a0N`}
          </text>
        </>
      )}
    </g>
  );
}

/** Where the energy of motion is: in the first disc, in the second or, as heat, in both. */
function EnergyBar({ now, before }: { now: Moment; before: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shares = [now.first_j, now.second_j, now.heat_j].map((j) => j / before);
  const hues = [FIRST_HUE, SECOND_HUE, HEAT_HUE];
  const words = ["first", "second", "heat"].map((key) => t(`experiments.spinup.scene.${key}`));
  const starts = shares.map((_, i) => shares.slice(0, i).reduce((sum, share) => sum + share, 0));
  return (
    <g>
      {shares.map((share, i) => (
        <g key={hues[i]}>
          <rect
            x={BAR.left + starts[i] * BAR.width}
            y={BAR.y}
            width={share * BAR.width}
            height={BAR.height}
            fill={hue(hues[i])}
          />
          <rect x={WORDS_X[i]} y={BAR.words - 11} width={12} height={12} rx={2} fill={hue(hues[i])} />
          <text x={WORDS_X[i] + 18} y={BAR.words} fontSize={15} className="fill-current tabular-nums">
            {`${words[i]} ${formatNumber(100 * share, 0, locale)}\u00a0%`}
          </text>
        </g>
      ))}
      <rect
        x={BAR.left}
        y={BAR.y}
        width={BAR.width}
        height={BAR.height}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
    </g>
  );
}

/**
 * The two discs, `clock` seconds after they touch (below nought still apart, without a clock at rest and apart): each from the front with
 * its speed, both from the same side, so that a mark going the other way round turns the other way; between them the two from the side;
 * below, where the energy of motion they began with is now.
 */
export function DiscsView({
  discs,
  shown,
  clock,
  lead,
}: {
  discs: Discs;
  shown: Outcome;
  clock: number | null;
  lead: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // Without a clock: both as they turn before they touch, drawn standing.
  const now = moment(discs, clock ?? 0);
  const apart = clock === null ? APART : Math.max(0, -clock / lead) * APART;
  const faces = [
    { key: "first", x: SCENE.left, turns: now.first_turns, rpm: now.first_rpm, colour: hue(FIRST_HUE) },
    { key: "second", x: SCENE.right, turns: now.second_turns, rpm: now.second_rpm, colour: hue(SECOND_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.spinup.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {faces.map(({ key, x, turns, rpm, colour }) => (
        <g key={key}>
          <text x={x} y={34} fontSize={15} textAnchor="middle" className="fill-current">
            {t(`experiments.spinup.scene.${key}`)}
          </text>
          <Face x={x} turns={turns} colour={colour} />
          <text x={x} y={216} fontSize={15} textAnchor="middle" className="fill-current tabular-nums">
            {`${formatNumber(rpm, 0, locale)}\u00a0${t("experiments.spinup.play.rpm")}`}
          </text>
        </g>
      ))}
      <Side discs={discs} apart={apart} rubbing={clock !== null && clock >= 0 && clock < shown.time_s} />
      <EnergyBar now={now} before={shown.before_j} />
    </svg>
  );
}

/** The charts' frame, in their own units, and the room kept free above and below the lines. */
const CHART = { width: 320, height: 204, left: 44, right: 310, top: 24, base: 172, room: 18 };
/** Two marks nearer than this would print over each other. */
const MARK_GAP = 11;

/** `values` without those whose mark would touch one before. */
function apartFrom(values: readonly number[], y: (v: number) => number): number[] {
  return values.reduce<number[]>(
    (kept, v) => (kept.some((k) => Math.abs(y(k) - y(v)) < MARK_GAP) ? kept : [...kept, v]),
    [],
  );
}

/** The frame of a chart: its two axes, the title above the upright one, the marks at its left. */
function Axes({ title, marks, y }: { title: string; marks: readonly number[]; y: (v: number) => number }) {
  const locale = useLocale();
  return (
    <g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <text x={4} y={14} fontSize={10} className="fill-current">
        {title}
      </text>
      {marks.map((v) => (
        <g key={v}>
          <line x1={CHART.left - 3} y1={y(v)} x2={CHART.left} y2={y(v)} stroke="currentColor" />
          <text x={CHART.left - 5} y={y(v) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The two speeds over the time, from shortly before the discs touch to shortly after they turn as one: two straight lines that meet. The
 * wedge between them, shaded, is by how much they slip past each other. A line marks the moment now.
 */
export function SpeedChart({
  discs,
  shown,
  clock,
  lead,
  end,
}: {
  discs: Discs;
  shown: Outcome;
  clock: number | null;
  lead: number;
  end: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [n1, n2, n] = [discs.first_rpm, discs.second_rpm, shown.common_rpm];
  const [low, high] = [Math.min(0, n2), Math.max(n1, n2)];
  const [from, to] = [CHART.base - CHART.room, CHART.top + CHART.room];
  const x = (s: number) => CHART.left + ((s + lead) / (end + lead)) * (CHART.right - CHART.left);
  const y = (rpm: number) => from + ((rpm - low) / (high - low)) * (to - from);
  const course = (start: number) =>
    `${x(-lead)},${y(start)} ${x(0)},${y(start)} ${x(shown.time_s)},${y(n)} ${x(end)},${y(n)}`;
  const names = [
    { key: "first", start: n1, above: n1 >= n2, colour: hue(FIRST_HUE) },
    { key: "second", start: n2, above: n1 < n2, colour: hue(SECOND_HUE) },
  ];
  const seconds = formatNumber(shown.time_s, 2, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.spinup.view_speed")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${x(0)},${y(n1)} ${x(shown.time_s)},${y(n)} ${x(0)},${y(n2)}`}
        fill={hue(HEAT_HUE)}
        fillOpacity={0.25}
      />
      <Axes title={t("experiments.spinup.chart.speed")} marks={apartFrom([0, n1, n2], y)} y={y} />
      {names.map(({ key, start, above, colour }) => (
        <g key={key}>
          <polyline points={course(start)} fill="none" stroke={colour} strokeWidth={2.5} />
          <text x={CHART.left + 3} y={y(start) + (above ? -6 : 13)} fontSize={10} className="fill-current">
            {t(`experiments.spinup.scene.${key}`)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={y(n) - 6} fontSize={10} textAnchor="end" className="fill-current">
        {formatNumber(n, 0, locale)}
      </text>
      <text x={x(0)} y={CHART.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
        0
      </text>
      {shown.time_s > 0 && (
        <text x={x(shown.time_s)} y={CHART.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {`${seconds}\u00a0s`}
        </text>
      )}
      <text
        x={(x(0) + x(shown.time_s)) / 2}
        y={CHART.base + 25}
        fontSize={10}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.spinup.chart.time")}
      </text>
      {clock !== null && (
        <line x1={x(clock)} y1={CHART.top} x2={x(clock)} y2={CHART.base} stroke="currentColor" strokeWidth={1.5} />
      )}
    </svg>
  );
}

/** The trick's chart: the page's discs pressed half as hard, as hard, and twice as hard. */
const PRESSES = [0.5, 1, 2];

/**
 * The heat made per second over the time, for three presses: a triangle each, high and short or low and long, and all of the same area.
 */
export function PowerChart({ discs }: { discs: Discs }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const runs = PRESSES.map((by) => {
    const press = by * discs.press_n;
    return { press, run: outcome({ ...discs, press_n: press }) };
  });
  const longest = Math.max(...runs.map(({ run }) => run.time_s));
  const most = Math.max(...runs.map(({ run }) => run.power_w));
  const x = (s: number) => CHART.left + (s / longest) * (CHART.right - 14 - CHART.left);
  const y = (w: number) => CHART.base - (w / most) * (CHART.base - CHART.top - 4);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.spinup.view_power")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {runs.map(({ press, run }) => (
        <g key={press}>
          <polygon
            points={`${CHART.left},${y(run.power_w)} ${x(run.time_s)},${CHART.base} ${CHART.left},${CHART.base}`}
            fill={hue(HEAT_HUE)}
            fillOpacity={0.16}
            stroke={hue(HEAT_HUE)}
            strokeWidth={1.8}
          />
          <text x={x(run.time_s / 2) + 6} y={y(run.power_w / 2) - 3} fontSize={11} className="fill-current">
            {`${formatNumber(press, 0, locale)}\u00a0N`}
          </text>
          <text x={x(run.time_s)} y={CHART.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
            {`${formatNumber(run.time_s, 2, locale)}\u00a0s`}
          </text>
        </g>
      ))}
      <Axes title={t("experiments.spinup.chart.power")} marks={runs.map(({ run }) => run.power_w)} y={y} />
    </svg>
  );
}
