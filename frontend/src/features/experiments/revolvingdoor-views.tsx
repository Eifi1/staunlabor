/**
 * The drawings of the two doors' page: `DoorsView`, `HeatChart` and `MeasuredChart`.
 *
 * Apart from `revolvingdoor-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `revolvingdoor-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/revolvingdoor.ts`): the
 * leaf, the arrows, the bays' colours and the bars; the people and the building are drawn freely.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BAYS,
  DOOR_M,
  figures,
  HEIGHTS_M,
  INSIDE_C,
  MEASURED,
  measuredModelLs,
  OUTSIDE_C,
  type DoorFigures,
  type Film,
  type Setup,
} from "./simulate/revolvingdoor";
import { STAGE, VIEW_FRAME } from "./stage";

/** The chart hues of the two doors, in both charts and for the bars. */
const SWING_HUE = 1;
const REVOLVING_HUE = 0;
const COLD = [64, 128, 214] as const;
const WARM = [222, 104, 48] as const;
const LEAF = "rgb(150,104,60)";
const rgb = (c: readonly number[]) => `rgb(${c.map((v) => Math.round(v)).join(",")})`;
/** Between the cold air's blue (0) and the room's orange (1). */
const mixed = (warmth: number) => rgb(COLD.map((c, i) => c + (WARM[i] - c) * warmth));

const VIEW = { width: 360, height: 282 } as const;
/** The house in section: its wall, its floor, the ceiling, the stairwell; `m` pixels to a metre. */
const HOUSE = { left: 6, wall: 82, right: 174, floor: 196, ceiling: 64, top: 30, shaft: 146, m: 55 } as const;
/** The drum from above. */
const DRUM = { left: 186, right: 354, x: 270, y: 113, r: 61 } as const;
const BAR = { y: 256, height: 12, wide: 160 } as const;
/** Pixels to a metre a second for the arrows, and the longest that fits. */
const ARROW = { per_m_s: 16, longest: 58 } as const;

/** One arrow through the doorway: cold inwards (to the right), warm outwards, as long as the air is fast, as bold as the gap is wide. */
function Arrow({ height, speed, gap }: { height: number; speed: number; gap: number }) {
  const y = HOUSE.floor - height * HOUSE.m;
  const half = Math.min(ARROW.longest, Math.abs(speed) * ARROW.per_m_s) / 2;
  if (half < 2) return null;
  const way = Math.sign(speed);
  const tip = HOUSE.wall + way * half;
  return (
    <path
      d={`M${HOUSE.wall - way * half},${y} H${tip} m${-way * 6},-4 l${way * 6},4 l${-way * 6},4`}
      fill="none"
      stroke={rgb(speed > 0 ? COLD : WARM)}
      strokeWidth={1 + 2.5 * gap}
      strokeOpacity={gap}
    />
  );
}

/** Someone on the way through, from the side. */
function Walker({ x }: { x: number }) {
  const head = HOUSE.floor - 1.6 * HOUSE.m;
  return (
    <g stroke="currentColor" fill="none" strokeWidth={3} strokeLinecap="round" strokeOpacity={0.75}>
      <circle cx={x} cy={head} r={5} fill="currentColor" stroke="none" fillOpacity={0.75} />
      <path d={`M${x},${head + 8} V${HOUSE.floor - 34} L${x - 6},${HOUSE.floor - 2} M${x},${HOUSE.floor - 34} l6,32`} />
    </g>
  );
}

/** The house with the swing door, cut open: the leaf, the air through the gap, the opening at the top of the stairwell. */
function SwingSide({ setup, film, walked }: { setup: Setup; film: Film; walked: number }) {
  const locale = useLocale();
  const { left, wall, right, floor, ceiling, top, shaft, m } = HOUSE;
  const lintel = floor - DOOR_M * m;
  const n = (v: number) => formatNumber(v, 0, locale);
  const tall = setup.shaft_m > 0;
  const level = floor - film.neutral_m * m;
  return (
    <g>
      <rect x={left} y={top} width={wall - left} height={floor - top} fill={rgb(COLD)} fillOpacity={0.16} />
      <rect x={wall} y={ceiling} width={right - wall} height={floor - ceiling} fill={rgb(WARM)} fillOpacity={0.18} />
      {tall && (
        <rect x={shaft} y={top} width={right - shaft} height={ceiling - top} fill={rgb(WARM)} fillOpacity={0.18} />
      )}
      <Walker x={left + 14 + (right - left - 28) * walked} />
      <g stroke="currentColor" strokeWidth={4} fill="none">
        <path d={`M${left},${floor} H${right}`} />
        <path d={`M${wall},${lintel} V${ceiling} H${tall ? shaft : right}`} />
        <path d={tall ? `M${shaft},${ceiling} V${top} M${right},${top} V${floor}` : `M${right},${ceiling} V${floor}`} />
      </g>
      <rect
        x={wall - 2 - 0.9 * m * film.gap}
        y={lintel}
        width={4 + 0.9 * m * film.gap}
        height={floor - lintel}
        fill={LEAF}
        fillOpacity={0.45}
        stroke={LEAF}
        strokeWidth={1.5}
      />
      {level > lintel && film.gap > 0.02 && (
        <line x1={wall - 34} y1={level} x2={wall + 34} y2={level} stroke="currentColor" strokeDasharray="3 3" />
      )}
      {HEIGHTS_M.map((height, i) => (
        <Arrow key={height} height={height} speed={film.speeds_m_s[i]} gap={film.gap} />
      ))}
      {tall && (
        <>
          <path
            d={`M${(shaft + right) / 2},${ceiling + 4} V${top + 2} m-5,7 l5,-7 l5,7`}
            fill="none"
            stroke={rgb(WARM)}
            strokeWidth={1 + 2.5 * film.gap}
            strokeOpacity={film.gap}
          />
          <text x={shaft - 6} y={top + 21} fontSize={13} textAnchor="end" className="fill-current">
            {`${n(setup.shaft_m)}\u00a0m`}
          </text>
        </>
      )}
      <text x={left + 6} y={top + 21} fontSize={13} className="fill-current">
        {`${n(setup.outside_c)}\u00a0°C`}
      </text>
      <text x={wall + 8} y={ceiling + 18} fontSize={13} className="fill-current">
        {`${n(INSIDE_C)}\u00a0°C`}
      </text>
    </g>
  );
}

/** A point of the drum's plan at `angle` (radians, counterclockwise from the room's side) and a share of the radius. */
const inDrum = (angle: number, share: number) =>
  [DRUM.x + DRUM.r * share * Math.cos(angle), DRUM.y - DRUM.r * share * Math.sin(angle)].map((v) => v.toFixed(1));
const arc = (from: number, to: number) =>
  `M${inDrum(from, 1).join(",")} A${DRUM.r},${DRUM.r} 0 0 0 ${inDrum(to, 1).join(",")}`;

/** The revolving door from above: four bays, each in the colour of its air, and the person in the first. */
function DrumPlan({ film }: { film: Film }) {
  const { left, right, x, y, r } = DRUM;
  const { top, floor } = HOUSE;
  const half = Math.PI / BAYS;
  // The first bay faces the outside, on the left, at the start; the door turns counterclockwise, as where one walks on the right.
  const middle = (i: number) => Math.PI + 2 * Math.PI * (film.turned + i / BAYS);
  const [px, py] = inDrum(middle(0), 0.58);
  return (
    <g>
      <rect x={left} y={top} width={x - left} height={floor - top} fill={rgb(COLD)} fillOpacity={0.16} />
      <rect x={x} y={top} width={right - x} height={floor - top} fill={rgb(WARM)} fillOpacity={0.18} />
      <path d={`M${x},${top} V${y - r} M${x},${y + r} V${floor}`} stroke="currentColor" strokeWidth={4} fill="none" />
      <circle cx={x} cy={y} r={r} fill="var(--bg-surface-2)" />
      {film.warmth.map((warmth, i) => (
        <path
          key={i}
          d={`${arc(middle(i) - half, middle(i) + half)} L${x},${y} Z`}
          fill={mixed(warmth)}
          fillOpacity={0.62}
        />
      ))}
      {film.warmth.map((_, i) => {
        const [wx, wy] = inDrum(middle(i) + half, 0.97);
        return <line key={i} x1={x} y1={y} x2={wx} y2={wy} stroke="currentColor" strokeWidth={3} />;
      })}
      <path
        d={`${arc(Math.PI / 4, (3 * Math.PI) / 4)} ${arc((5 * Math.PI) / 4, (7 * Math.PI) / 4)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={5}
      />
      <circle cx={px} cy={py} r={8} fill="currentColor" stroke="var(--bg-surface-2)" strokeWidth={2} />
    </g>
  );
}

/** Both doors at one moment of a passage, and under each the cold air it has let in so far, on one scale. */
export function DoorsView({
  setup,
  shown,
  film,
  walked,
}: {
  setup: Setup;
  shown: DoorFigures;
  film: Film;
  /** How far the person at the swing door has come, 0 to 1. */
  walked: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.revolvingdoor.scene.${key}`);
  const most = Math.max(shown.swing_m3, shown.revolving_m3);
  const sides = [
    { key: "swing", from: HOUSE.left, to: HOUSE.right, split: HOUSE.wall, volume: film.swing_m3, hue: SWING_HUE },
    { key: "revolving", from: DRUM.left, to: DRUM.right, split: DRUM.x, volume: film.revolving_m3, hue: REVOLVING_HUE },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.revolvingdoor.view_doors")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <SwingSide setup={setup} film={film} walked={walked} />
      <DrumPlan film={film} />
      {sides.map(({ key, from, to, split, volume, hue: colour }) => (
        <g key={key} textAnchor="middle">
          <text x={(from + to) / 2} y={20} fontSize={14} fontWeight={600} className="fill-current">
            {w(key)}
          </text>
          <text x={(from + split) / 2} y={213} fontSize={13} className="fill-current">
            {w("outside")}
          </text>
          <text x={(split + to) / 2} y={213} fontSize={13} className="fill-current">
            {w("inside")}
          </text>
          <text x={(from + to) / 2} y={BAR.y - 8} fontSize={17} fontWeight={700} className="fill-current">
            {`${formatNumber(volume, 1, locale)}\u00a0m³`}
          </text>
          <rect
            x={from + 4}
            y={BAR.y}
            width={BAR.wide}
            height={BAR.height}
            rx={3}
            fill="currentColor"
            fillOpacity={0.12}
          />
          <rect
            x={from + 4}
            y={BAR.y}
            width={BAR.wide * Math.min(1, volume / most)}
            height={BAR.height}
            rx={3}
            fill={hue(colour)}
          />
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 360, height: 262, left: 42, right: 346, top: 58, foot: 212 } as const;
const across = (share: number) => CHART.left + (CHART.right - CHART.left) * share;
const up = (share: number) => CHART.foot - (CHART.foot - CHART.top) * share;

/** Round steps for an axis up to `most`: at most five of them. */
function ticksTo(most: number): number[] {
  const step = [0.2, 0.5, 1, 2, 5, 10, 20, 50].find((s) => most / s <= 5) ?? 100;
  return Array.from({ length: Math.ceil(most / step) + 1 }, (_, i) => i * step);
}

/** A chart's frame: the lines across with their figures, the figures below, and what the axes mean. */
function Axes({
  ups,
  alongs,
  axisX,
}: {
  ups: readonly number[];
  alongs: readonly { at: number; text: string }[];
  axisX: string;
}) {
  const locale = useLocale();
  const top = ups[ups.length - 1];
  return (
    <>
      {ups.map((v) => (
        <g key={v}>
          <line
            x1={CHART.left}
            y1={up(v / top)}
            x2={CHART.right}
            y2={up(v / top)}
            stroke="currentColor"
            strokeOpacity={v === 0 ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={up(v / top) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(v, Number.isInteger(ups[1]) ? 0 : 1, locale)}
          </text>
        </g>
      ))}
      {alongs.map(({ at, text }) => (
        <g key={text}>
          <line x1={across(at)} y1={CHART.foot} x2={across(at)} y2={CHART.foot + 5} stroke="currentColor" />
          <text x={across(at)} y={CHART.foot + 19} fontSize={13} textAnchor="middle" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 10}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {axisX}
      </text>
    </>
  );
}

const chartShare = (c: number) => (c - OUTSIDE_C[0]) / (OUTSIDE_C[1] - OUTSIDE_C[0]);
const TEMPERATURES = Array.from({ length: 15 }, (_, i) => OUTSIDE_C[0] + 2.5 * i);

/** The kilowatts through each door over the cold outside, for the people and doors set; a dot where the page stands. */
export function HeatChart({ setup, shown }: { setup: Setup; shown: DoorFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.revolvingdoor.${key}`);
  const { people_min, hold_s, shaft_m, rpm } = setup;
  const runs = useMemo(
    () => TEMPERATURES.map((outside_c) => figures({ outside_c, people_min, hold_s, shaft_m, rpm })),
    [people_min, hold_s, shaft_m, rpm],
  );
  const ups = ticksTo(Math.max(...runs.flatMap((run) => [run.swing_kw, run.revolving_kw])));
  const top = ups[ups.length - 1];
  const doors = [
    { key: "swing", hue: SWING_HUE, of: (f: DoorFigures) => f.swing_kw },
    { key: "revolving", hue: REVOLVING_HUE, of: (f: DoorFigures) => f.revolving_kw },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={w("view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        ups={ups}
        alongs={[-20, -10, 0, 10].map((c) => ({ at: chartShare(c), text: formatNumber(c, 0, locale) }))}
        axisX={w("chart.axis_x")}
      />
      <line
        x1={across(chartShare(setup.outside_c))}
        y1={CHART.top}
        x2={across(chartShare(setup.outside_c))}
        y2={CHART.foot}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {doors.map(({ key, hue: colour, of }, i) => (
        <g key={key}>
          <polyline
            points={runs
              .map((run, k) => `${across(chartShare(TEMPERATURES[k])).toFixed(1)},${up(of(run) / top).toFixed(1)}`)
              .join(" ")}
            fill="none"
            stroke={hue(colour)}
            strokeWidth={2.5}
            strokeDasharray={key === "revolving" ? "7 4" : undefined}
          />
          <circle
            cx={across(chartShare(setup.outside_c))}
            cy={up(of(shown) / top)}
            r={4.5}
            fill={hue(colour)}
            stroke="currentColor"
          />
          <line
            x1={12}
            y1={16 + 20 * i}
            x2={36}
            y2={16 + 20 * i}
            stroke={hue(colour)}
            strokeWidth={3}
            strokeDasharray={key === "revolving" ? "7 4" : undefined}
          />
          <text x={43} y={20 + 20 * i} fontSize={13} className="fill-current">
            {w(`chart.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

const WIDEST_K = 60;
const MOST_LS = 500;

/** The air a revolving door carries at 5 turns a minute: the model's curve and Schutrum's measured points. */
export function MeasuredChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.revolvingdoor.${key}`);
  const model = measuredModelLs();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={w("view_measured")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        ups={[0, 100, 200, 300, 400, MOST_LS]}
        alongs={[0, 20, 40, 60].map((k) => ({ at: k / WIDEST_K, text: String(k) }))}
        axisX={w("measured.axis_x")}
      />
      <polyline
        points={MEASURED.map(
          ([dt], i) => `${across(dt / WIDEST_K).toFixed(1)},${up(model[i] / MOST_LS).toFixed(1)}`,
        ).join(" ")}
        fill="none"
        stroke={hue(REVOLVING_HUE)}
        strokeWidth={2.5}
      />
      {MEASURED.map(([dt, ls]) => (
        <circle
          key={dt}
          cx={across(dt / WIDEST_K)}
          cy={up(ls / MOST_LS)}
          r={4.5}
          fill={hue(SWING_HUE)}
          stroke="currentColor"
        />
      ))}
      <line x1={12} y1={16} x2={36} y2={16} stroke={hue(REVOLVING_HUE)} strokeWidth={3} />
      <text x={43} y={20} fontSize={13} className="fill-current">
        {w("measured.model")}
      </text>
      <circle cx={24} cy={36} r={4.5} fill={hue(SWING_HUE)} stroke="currentColor" />
      <text x={43} y={40} fontSize={13} className="fill-current">
        {w("measured.points")}
      </text>
    </svg>
  );
}
