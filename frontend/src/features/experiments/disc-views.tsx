/**
 * The drawings of the page on why a cloud becomes a disc: `SceneView`, `CourseChart`, `MeetingView`, `PlanetsView`.
 *
 * Apart from `disc-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `disc-sections.tsx` the text below it. Every number drawn is the port's (`simulate/disc.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  PLANET_NAMES,
  ROUNDS,
  STAR_RADIUS,
  STEPS_A_ROUND,
  meeting,
  spin,
  type DiscFigures,
  type SolarSystem,
  type State,
} from "./simulate/disc";
import { STAGE, VIEW_FRAME } from "./stage";

const SAME_HUE = 2;
const AGAINST_HUE = 4;
const STAR_HUE = 3;

/** The scene in its own units: two square panels, their middles, and the cloud's radius; `SHOWN` radii each way. */
const SCENE = { width: 560, height: 326, panel: 268, top: 28, side: 140, above: 420, legend: 316 } as const;
const SHOWN = 1.3;
const UNIT = SCENE.panel / 2 / SHOWN;
const MIDDLE = SCENE.top + SCENE.panel / 2;

/** One path of dots, a stroke with round ends for each: 800 circles redrawn 60 times a second would be too many. */
function dots(clumps: number[][], x0: number, up: 1 | 2): string {
  return clumps
    .filter((c) => Math.abs(c[0]) < SHOWN - 0.03 && Math.abs(c[up]) < SHOWN - 0.03)
    .map((c) => `M${(x0 + UNIT * c[0]).toFixed(1)},${(MIDDLE - UNIT * c[up]).toFixed(1)}h0.01`)
    .join("");
}

/** The cloud twice at the same moment: from the side with the plane it settles into, and from above; the clumps that
 *  go round the common way in one colour, the others in another, the star in the middle. */
export function SceneView({ state }: { state: State }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.disc.scene.${key}`);
  const same = state.clumps.filter((c) => spin(c) > 0);
  const against = state.clumps.filter((c) => spin(c) <= 0);
  const panels = [
    { key: "side", x0: SCENE.side, up: 2 },
    { key: "above", x0: SCENE.above, up: 1 },
  ] as const;
  const legend = [
    { key: "same", x: SCENE.side - SCENE.panel / 2 + 10, colour: hue(SAME_HUE) },
    { key: "against", x: SCENE.above - SCENE.panel / 2 + 10, colour: hue(AGAINST_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.disc.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {panels.map(({ key, x0, up }) => (
        <g key={key}>
          <text x={x0 - SCENE.panel / 2} y={19} fontSize={15} className="fill-current">
            {s(key)}
          </text>
          <rect
            x={x0 - SCENE.panel / 2}
            y={SCENE.top}
            width={SCENE.panel}
            height={SCENE.panel}
            rx={4}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.35}
          />
          {key === "side" && (
            <line
              x1={x0 - SCENE.panel / 2}
              y1={MIDDLE}
              x2={x0 + SCENE.panel / 2}
              y2={MIDDLE}
              stroke="currentColor"
              strokeOpacity={0.6}
              strokeDasharray="5 5"
            />
          )}
          <circle cx={x0} cy={MIDDLE} r={UNIT * STAR_RADIUS} fill={hue(STAR_HUE)} />
          <path d={dots(same, x0, up)} stroke={hue(SAME_HUE)} strokeWidth={4} strokeLinecap="round" fill="none" />
          <path d={dots(against, x0, up)} stroke={hue(AGAINST_HUE)} strokeWidth={4} strokeLinecap="round" fill="none" />
        </g>
      ))}
      <text x={SCENE.above + SCENE.panel / 2} y={19} fontSize={15} textAnchor="end" className="fill-current">
        {`${formatNumber(state.steps / STEPS_A_ROUND, 1, locale)} ${s("rounds")}`}
      </text>
      {legend.map(({ key, x, colour }) => (
        <g key={key}>
          <circle cx={x} cy={SCENE.legend - 5} r={5} fill={colour} />
          <text x={x + 12} y={SCENE.legend} fontSize={15} className="fill-current">
            {s(key)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** A point of the chart: the rounds gone by, the share that goes the common way, half of them within this angle. */
export interface Mark {
  rounds: number;
  same_way: number | null;
  angle_deg: number | null;
}

/** The chart's frame, in its own units; both lines are read on one scale from 0 to 100. */
const CHART = { width: 320, height: 160, left: 30, right: 310, top: 12, base: 132 } as const;

/** The share that goes round the common way, in per cent, and the angle over the plane that half of them keep to, in
 *  degrees, over the rounds. */
export function CourseChart({ marks, shown }: { marks: Mark[]; shown: DiscFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.disc.chart.${key}`);
  const x = (rounds: number) => CHART.left + (rounds / ROUNDS) * (CHART.right - CHART.left);
  const y = (value: number) => CHART.base - (value / 100) * (CHART.base - CHART.top);
  const line = (value: (mark: Mark) => number | null) =>
    marks
      .map((mark) => ({ rounds: mark.rounds, value: value(mark) }))
      .flatMap((at) => (at.value === null ? [] : [`${x(at.rounds).toFixed(1)},${y(at.value).toFixed(1)}`]))
      .join(" ");
  const same = 100 * (shown.same_way ?? 0);
  const angle = shown.angle_deg ?? 0;
  // This line can be a jagged one: its words stand clear of all of it that runs above or below them.
  const beside = [angle, ...marks.flatMap((m) => (m.rounds > ROUNDS / 2 && m.angle_deg !== null ? [m.angle_deg] : []))];
  const under = y(Math.min(...beside)) + 12;
  const lines = [
    {
      key: "same",
      points: line((mark) => (mark.same_way === null ? null : 100 * mark.same_way)),
      colour: hue(SAME_HUE),
      // The words stand under a line near the top and over one in the middle, clear of the other's.
      at: y(same) + (same > 85 ? 15 : -7),
      words: `${c("same")}: ${formatNumber(same, 0, locale)} %`,
    },
    {
      key: "angle",
      points: line((mark) => mark.angle_deg),
      colour: hue(STAR_HUE),
      at: under < CHART.base - 3 ? under : y(Math.max(...beside)) - 6,
      words: `${c("angle")}: ${formatNumber(angle, 1, locale)}°`,
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.disc.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 50, 100].map((value) => (
        <text key={value} x={CHART.left - 5} y={y(value) + 4} fontSize={10} textAnchor="end" className="fill-current">
          {value}
        </text>
      ))}
      {lines.map(({ key, points, colour, at, words }) => (
        <g key={key}>
          <polyline points={points} fill="none" stroke={colour} strokeWidth={2} />
          <text x={CHART.right} y={at} fontSize={10} textAnchor="end" className="fill-current">
            {words}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.height - 9} fontSize={10} textAnchor="end" className="fill-current">
        {`${ROUNDS} ${t("experiments.disc.scene.rounds")}`}
      </text>
    </svg>
  );
}

/** The two that stick, in the drawing's units: each half's middle, the first circles' radius, the speed's arrow. */
const MEET = {
  width: 320,
  height: 170,
  before: 82,
  after: 238,
  cy: 76,
  r: 62,
  arrow: 46,
  tilt: 45,
  words: 158,
} as const;

/** Two clumps on circles tilted to either side, seen edge-on where they meet; and stuck together: the speed
 *  left right after, and the circle in the plane between that further bumps round their orbit off to, as the port has it. */
export function MeetingView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { before, after, cy, r, arrow } = MEET;
  const slope = (MEET.tilt * Math.PI) / 180;
  const kept = meeting(MEET.tilt);
  const s = (key: string) => t(`experiments.disc.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${MEET.width} ${MEET.height}`}
      role="img"
      aria-label={t("experiments.disc.view_meeting")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="disc-head" viewBox="0 0 8 8" refX={6} refY={4} markerWidth={4.5} markerHeight={4.5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
      </defs>
      {[-1, 1].map((way) => {
        const [dx, dy] = [Math.cos(slope), way * Math.sin(slope)];
        return (
          <g key={way}>
            <line
              x1={before - r * dx}
              y1={cy - r * dy}
              x2={before + r * dx}
              y2={cy + r * dy}
              stroke={hue(SAME_HUE)}
              strokeOpacity={0.6}
              strokeWidth={2}
            />
            <line
              x1={before}
              y1={cy}
              x2={before + arrow * dx}
              y2={cy + arrow * dy}
              stroke="currentColor"
              strokeWidth={3}
              markerEnd="url(#disc-head)"
            />
          </g>
        );
      })}
      <circle cx={before} cy={cy} r={6} fill={hue(SAME_HUE)} />
      <line
        x1={after - r * kept.size}
        y1={cy}
        x2={after + r * kept.size}
        y2={cy}
        stroke={hue(SAME_HUE)}
        strokeOpacity={0.6}
        strokeWidth={2}
      />
      <line
        x1={after}
        y1={cy}
        x2={after + arrow * kept.speed}
        y2={cy}
        stroke="currentColor"
        strokeWidth={3}
        markerEnd="url(#disc-head)"
      />
      <circle cx={after} cy={cy} r={8} fill={hue(SAME_HUE)} />
      <text x={before} y={MEET.words} fontSize={10} textAnchor="middle" className="fill-current">
        {s("before")}
      </text>
      <text x={after} y={MEET.words} fontSize={10} textAnchor="middle" className="fill-current">
        {s("after")}
      </text>
    </svg>
  );
}

/** The table of the sun and its planets, in its own units: where names and bars start, and the bars' lengths. */
const TABLE = { width: 320, height: 200, row: 19, first: 36, name: 6, tilt: 82, spin: 196, tiltLong: 60, spinLong: 76 };

/** Each planet's tilt to the common plane and its share of the spin, the sun's share above them, as bars. */
export function PlanetsView({ system }: { system: SolarSystem }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.disc.planets.${key}`);
  const steepest = Math.max(...Object.values(system.tilts));
  const largest = Math.max(...Object.values(system.spins));
  const rows = [
    { name: "sun", tilt: null, spins: system.sun_spin },
    ...PLANET_NAMES.map((name) => ({ name, tilt: system.tilts[name], spins: system.spins[name] })),
  ];
  const percent = (share: number) =>
    `${share < 0.0005 ? "< " : ""}${formatNumber(Math.max(0.1, 100 * share), 1, locale)} %`;
  return (
    <svg
      viewBox={`0 0 ${TABLE.width} ${TABLE.height}`}
      role="img"
      aria-label={t("experiments.disc.view_planets")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={TABLE.tilt} y={14} fontSize={10} className="fill-current">
        {s("tilt")}
      </text>
      <text x={TABLE.spin} y={14} fontSize={10} className="fill-current">
        {s("spin")}
      </text>
      {rows.map(({ name, tilt, spins }, k) => {
        const y = TABLE.first + k * TABLE.row;
        const tiltLong = tilt === null ? 0 : (tilt / steepest) * TABLE.tiltLong;
        const spinLong = (spins / largest) * TABLE.spinLong;
        return (
          <g key={name} fontSize={10}>
            <text x={TABLE.name} y={y} className="fill-current">
              {s(name)}
            </text>
            {tilt !== null && (
              <>
                <rect x={TABLE.tilt} y={y - 9} width={tiltLong} height={10} fill={hue(STAR_HUE)} />
                <text x={TABLE.tilt + tiltLong + 4} y={y} className="fill-current">
                  {`${formatNumber(tilt, 1, locale)}°`}
                </text>
              </>
            )}
            <rect x={TABLE.spin} y={y - 9} width={spinLong} height={10} fill={hue(SAME_HUE)} />
            <text x={TABLE.spin + spinLong + 4} y={y} className="fill-current">
              {percent(spins)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
