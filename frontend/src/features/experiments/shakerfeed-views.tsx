/**
 * The drawings of the shaken track: `BowlView`, `LensView`, `ShakeChart` with its `PhaseLegend`, `DirectionChart`.
 *
 * The page (`shakerfeed-page.tsx`) holds the state and the play, `shakerfeed-sections.tsx` the text below it, and this file the drawings.
 * Each view's own comment says what it shows. Every number drawn is the port's (`simulate/shakerfeed.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { moment, phaseAt, speedMmS, type Kind, type Phase, type Setup } from "./simulate/shakerfeed";
import { STAGE, VIEW_FRAME } from "./stage";

const PART_HUE = 0;
const TRACK_HUE = 1;
/** The phases' colours, and the order they stand in under the chart. */
const KINDS: readonly (readonly [Kind, number])[] = [
  ["back", 2],
  ["forward", 3],
  ["flight", 4],
  ["rest", 5],
];

/** The bowl seen from above at a slant: 1.5 units a millimetre, the spiral track's radius from `inner` to `outer` in one and a half turns. */
const BOWL = {
  width: 420,
  height: 285,
  x: 205,
  floor: 205,
  scale: 1.5,
  inner: 78,
  outer: 135,
  flat: 0.45,
  lift: 0.893,
};
const TURNS = 1.5;
/** From one screw to the next, mm. */
export const SCREW_GAP_MM = 46;
/** The track's length, mm. */
const LENGTH_MM = (Math.PI * TURNS * (BOWL.inner + BOWL.outer)) / BOWL.scale;

/** Where the track is `mm` from its foot, and which way it leads there, degrees. */
function onSpiral(mm: number, slopeDeg: number): { x: number; y: number; turned: number } {
  const { x, floor, scale, inner, outer, flat, lift } = BOWL;
  // The length grows as the radius does: solved for the share of the turns.
  const grows = outer - inner;
  const share = (Math.sqrt(inner * inner + (grows * mm * scale) / (Math.PI * TURNS)) - inner) / grows;
  const radius = inner + grows * share;
  const angle = Math.PI + 2 * Math.PI * TURNS * share;
  const rise = mm * scale * Math.tan((slopeDeg * Math.PI) / 180) * lift;
  const ahead = { x: -Math.sin(angle), y: flat * Math.cos(angle) };
  return {
    x: x + radius * Math.cos(angle),
    y: floor + flat * radius * Math.sin(angle) - rise,
    turned: (Math.atan2(ahead.y, ahead.x) * 180) / Math.PI,
  };
}

/** A screw lying on the track, its head behind. */
function Screw({ x, y, turned, colour }: { x: number; y: number; turned: number; colour: string }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turned.toFixed(1)})`} fill={colour}>
      <rect x={-6} y={-1.8} width={14} height={3.6} rx={1} />
      <rect x={-10} y={-4.5} width={4.5} height={9} rx={1.5} />
    </g>
  );
}

/** The screws left on the bowl's floor. */
const LOOSE = [
  [150, 208, 20],
  [172, 224, -35],
  [190, 198, 70],
  [206, 216, 5],
  [226, 203, -60],
  [246, 219, 40],
  [262, 206, -10],
] as const;

/**
 * The bowl without its wall: the spiral track and the screws on it, `goneMm` further than at the start, in real time. The trembling itself is
 * too small to be seen at this size.
 */
export function BowlView({ setup, speed, goneMm }: { setup: Setup; speed: number; goneMm: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const first = ((goneMm % SCREW_GAP_MM) + SCREW_GAP_MM) % SCREW_GAP_MM;
  const screws = Array.from(
    { length: Math.ceil((LENGTH_MM - first) / SCREW_GAP_MM) },
    (_, i) => first + i * SCREW_GAP_MM,
  );
  const end = onSpiral(LENGTH_MM, setup.slope_deg);
  // Half a turn at a time, from the foot up: what is higher stands before what is lower.
  const halves = [0, 1, 2].map((i) => [(i * LENGTH_MM) / 3, ((i + 1) * LENGTH_MM) / 3] as const);
  return (
    <svg
      viewBox={`0 0 ${BOWL.width} ${BOWL.height}`}
      role="img"
      aria-label={t("experiments.shakerfeed.view_bowl")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ellipse
        cx={BOWL.x}
        cy={BOWL.floor}
        rx={BOWL.inner - 6}
        ry={(BOWL.inner - 6) * BOWL.flat}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {LOOSE.map(([x, y, turned]) => (
        <Screw key={x} x={x} y={y} turned={turned} colour={hue(PART_HUE)} />
      ))}
      {halves.map(([from, to]) => {
        const points = Array.from({ length: 41 }, (_, i) => onSpiral(from + ((to - from) * i) / 40, setup.slope_deg))
          .map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`)
          .join(" ");
        return (
          <g key={from}>
            <polyline points={points} fill="none" stroke="currentColor" strokeWidth={16} />
            <polyline points={points} fill="none" stroke="var(--bg-surface)" strokeWidth={13} />
            {screws
              .filter((mm) => mm >= from && mm < to)
              .map((mm) => (
                <Screw
                  key={Math.round((mm - first) / SCREW_GAP_MM)}
                  {...onSpiral(mm, setup.slope_deg)}
                  colour={hue(PART_HUE)}
                />
              ))}
          </g>
        );
      })}
      <path d={`M${end.x - 9},${end.y} l62,10`} fill="none" stroke="currentColor" strokeWidth={3} />
      <g fontSize={14} className="fill-current tabular-nums">
        <text x={8} y={20} data-testid="speed">
          {`${formatNumber(speed, 1, locale)}\u00a0mm/s`}
        </text>
        <text x={412} y={20} textAnchor="end">
          {`${t("experiments.shakerfeed.scene.slope")} ${formatNumber(setup.slope_deg, 1, locale)}°`}
        </text>
      </g>
    </svg>
  );
}

/** The track through the lens: 100 units a millimetre; `top` is its surface at rest. */
const LENS = { width: 420, height: 245, scale: 100, middle: 210, top: 140, gap: 140 };

/**
 * A piece of the track, a hundred times enlarged and slowed: it swings along the slanted line, the parts on it are pulled, braked or
 * thrown. `share` of the shake is over, `wayMm` the part has come in the shakes before. The arrow on a part is how hard it presses.
 */
export function LensView({
  setup,
  phases,
  share,
  wayMm,
}: {
  setup: Setup;
  phases: readonly Phase[];
  share: number;
  wayMm: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = moment(setup, phases, share);
  const { kind } = phaseAt(phases, share);
  const { width, height, scale, middle, top, gap } = LENS;
  const along = scale * now.along_mm;
  const surface = top - scale * now.across_mm;
  const part = along + scale * (wayMm + now.way_mm);
  const first = (((part % gap) + gap) % gap) - gap;
  const arrow = 16 * now.press;
  const foot = surface - scale * now.height_mm;
  const angle = (setup.shake_deg * Math.PI) / 180;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.shakerfeed.view_lens")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g transform={`rotate(${-setup.slope_deg} ${middle} ${top})`}>
        <rect x={-120} y={surface} width={660} height={200} fill={hue(TRACK_HUE)} fillOpacity={0.35} />
        <line x1={-120} y1={surface} x2={540} y2={surface} stroke={hue(TRACK_HUE)} strokeWidth={3} />
        {Array.from({ length: 32 }, (_, i) => -100 + i * 20 + along).map((x, i) => (
          <line
            key={i}
            x1={x}
            y1={surface}
            x2={x}
            y2={surface + (i % 5 ? 6 : 12)}
            stroke={hue(TRACK_HUE)}
            strokeWidth={2}
          />
        ))}
        {[0, 1, 2, 3, 4].map((i) => {
          const x = first + i * gap;
          return (
            <g key={i}>
              <rect x={x - 17} y={foot - 18} width={34} height={17} rx={3} fill={hue(PART_HUE)} />
              {arrow > 3 && (
                <path
                  d={`M${x},${foot - 24 - arrow} V${foot - 22} m-5,-7 l5,7 l5,-7`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                />
              )}
            </g>
          );
        })}
        {/* The line the track swings on. */}
        <path
          d={`M${middle - 30 * Math.cos(angle)},${top + 58 + 30 * Math.sin(angle)} l${60 * Math.cos(angle)},${-60 * Math.sin(angle)}`}
          stroke="currentColor"
          strokeWidth={3}
          strokeDasharray="6 4"
        />
      </g>
      <g fontSize={14} className="fill-current tabular-nums">
        <text x={8} y={20} data-testid="phase">
          {t(`experiments.shakerfeed.kinds.${kind}`)}
        </text>
        <text x={412} y={20} textAnchor="end">
          {`${t("experiments.shakerfeed.scene.press")} ${formatNumber(now.press, 1, locale)}\u00a0×`}
        </text>
      </g>
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 210, left: 40, right: 310, top: 26, base: 150 };

/** One shake: the track's and the part's speed along the track, below them the phases, the moment of the lens as a line. */
export function ShakeChart({ setup, phases, share }: { setup: Setup; phases: readonly Phase[]; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const course = useMemo(
    () => Array.from({ length: 121 }, (_, i) => ({ at: i / 120, ...moment(setup, phases, i / 120) })),
    [setup, phases],
  );
  const highest = Math.max(...course.flatMap((m) => [Math.abs(m.track_mm_s), Math.abs(m.part_mm_s)]));
  const x = (at: number) => left + at * (right - left);
  const y = (v: number) => (top + base) / 2 - (v / highest) * ((base - top) / 2);
  const line = (key: "track_mm_s" | "part_mm_s") =>
    course.map((m) => `${x(m.at).toFixed(1)},${y(m[key]).toFixed(1)}`).join(" ");
  const from = phases[0].start;
  const at = (phase: number) => x((phase - from) / (2 * Math.PI));
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.shakerfeed.view_shake")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor">
        <line x1={left} y1={top} x2={left} y2={base} />
        <line x1={left} y1={y(0)} x2={right} y2={y(0)} strokeOpacity={0.5} />
      </g>
      <polyline points={line("track_mm_s")} fill="none" stroke={hue(TRACK_HUE)} strokeWidth={2} strokeDasharray="5 3" />
      <polyline points={line("part_mm_s")} fill="none" stroke={hue(PART_HUE)} strokeWidth={2.6} />
      {phases.map((phase) => (
        <rect
          key={phase.start}
          x={at(phase.start)}
          y={base + 6}
          width={Math.max(0, at(phase.end) - at(phase.start))}
          height={10}
          fill={hue(KINDS.find(([kind]) => kind === phase.kind)?.[1] ?? 0)}
        />
      ))}
      <line x1={x(share)} y1={top} x2={x(share)} y2={base + 18} stroke="currentColor" strokeWidth={1.5} />
      <g fontSize={10} className="fill-current">
        <text x={4} y={14}>
          {t("experiments.shakerfeed.chart.speed")}
        </text>
        {[highest, 0, -highest].map((v) => (
          <text key={v} x={left - 5} y={y(v) + 3.5} textAnchor="end">
            {n(v, 0)}
          </text>
        ))}
        <text x={left} y={base + 31} textAnchor="middle">
          0
        </text>
        <text x={right} y={base + 31} textAnchor="end">
          {`${n(1000 / setup.rate_hz, 0)}\u00a0ms`}
        </text>
        <text x={(left + right) / 2} y={base + 48} textAnchor="middle">
          {t("experiments.shakerfeed.chart.time")}
        </text>
      </g>
    </svg>
  );
}

/** What the chart's two lines and the colours below them are. */
export function PhaseLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const entries = [
    { key: "part", word: t("experiments.shakerfeed.chart.part"), colour: hue(PART_HUE) },
    { key: "track", word: t("experiments.shakerfeed.chart.track"), colour: hue(TRACK_HUE) },
    ...KINDS.map(([kind, index]) => ({
      key: kind,
      word: t(`experiments.shakerfeed.kinds.${kind}`),
      colour: hue(index),
    })),
  ];
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {entries.map(({ key, word, colour }) => (
        <li key={key} className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-2 w-4 rounded-sm" style={{ backgroundColor: colour }} />
          {word}
        </li>
      ))}
    </ul>
  );
}

/** The trick's chart: directions up to 60°, speeds from 15 mm/s down to 30 up. */
const DIRECTIONS = { most: 60, lowest: -15, highest: 30 };

/** The speed up the page's first track by the direction of the shaking: along the track it goes down, slanted enough it goes up. */
export function DirectionChart({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top } = CHART;
  const base = 172;
  const speeds = useMemo(
    () =>
      Array.from({ length: 61 }, (_, i) => (i / 60) * DIRECTIONS.most).map((deg) => ({
        deg,
        v: speedMmS({ ...start, shake_deg: deg }),
      })),
    [start],
  );
  const x = (deg: number) => left + (deg / DIRECTIONS.most) * (right - left);
  const y = (v: number) => base - ((v - DIRECTIONS.lowest) / (DIRECTIONS.highest - DIRECTIONS.lowest)) * (base - top);
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.shakerfeed.view_direction")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <line x1={left} y1={y(0)} x2={right} y2={y(0)} stroke="currentColor" strokeDasharray="4 4" />
      <polyline
        points={speeds.map(({ deg, v }) => `${x(deg).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(PART_HUE)}
        strokeWidth={2.6}
      />
      <circle cx={x(start.shake_deg)} cy={y(speedMmS(start))} r={4.5} fill={hue(PART_HUE)} stroke="currentColor" />
      <g fontSize={10} className="fill-current">
        <text x={4} y={14}>
          {t("experiments.shakerfeed.chart.climb")}
        </text>
        {[-10, 0, 10, 20].map((v) => (
          <text key={v} x={left - 5} y={y(v) + 3.5} textAnchor="end">
            {n(v)}
          </text>
        ))}
        {[0, 15, 30, 45, 60].map((deg) => (
          <text key={deg} x={x(deg)} y={base + 14} textAnchor="middle">
            {`${n(deg)}°`}
          </text>
        ))}
        <text x={left + 8} y={y(20)}>
          {t("experiments.shakerfeed.chart.up")}
        </text>
        <text x={right - 6} y={y(-8)} textAnchor="end">
          {t("experiments.shakerfeed.chart.down")}
        </text>
        <text x={(left + right) / 2} y={base + 30} textAnchor="middle">
          {t("experiments.shakerfeed.chart.direction")}
        </text>
      </g>
    </svg>
  );
}
