/**
 * The drawings of the ketchup's page: `SceneView`, `WidthChart`, `PushChart`.
 *
 * Apart from `ketchup-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `ketchup-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/ketchup.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { doubled, FLOW_PA, LENGTH_M, speedMS, wallPa, type KetchupFigures, type Tube } from "./simulate/ketchup";
import { STAGE, VIEW_FRAME } from "./stage";

/** Ketchup's red, and a paler one for the core that moves as one piece. */
const RED = "rgb(190 32 24)";
const CORE = "rgb(226 84 62)";

/** The scene in its own units: the tube's middle, half the ketchup's length, the plate, and the two pulls' scale. */
const SCENE = { width: 440, height: 272, x: 110, y: 104, half: 84, plate: 240 } as const;
const BAR = { left: 268, right: 294, top: 30, base: 206, words: 302 } as const;
const PX_PER_MM = (2 * SCENE.half) / (LENGTH_M * 1000);
/** The widest tube the page offers, mm: the puddle is largest for it. */
const WIDEST = 28;

const NEED_HUE = 1;
const PULL_HUE = 4;

/** What the tube is doing: whether its mouth is open, whether it was jolted, the ketchup flowing, the share that is out. */
export interface Doing {
  open: boolean;
  jolted: boolean;
  flowing: boolean;
  out: number;
}

/** The tube with the ketchup in it, its mouth at the right end before it is turned. */
function TubeView({ tube, shown, doing }: { tube: Tube; shown: KetchupFigures; doing: Doing }) {
  const { half } = SCENE;
  const wide = tube.diameter_mm * PX_PER_MM;
  const wall = wide / 2 + 1.5;
  const from = -half + 2 * half * doing.out;
  const arrow = wide / 2 + 14;
  return (
    <g transform={`translate(${SCENE.x} ${SCENE.y}) rotate(${tube.tilt_deg})`}>
      <rect x={from} y={-wide / 2} width={Math.max(0, half - from)} height={wide} fill={RED} />
      {doing.flowing && doing.out < 1 && (
        <rect
          x={from}
          y={(-wide * shown.core) / 2}
          width={Math.max(0, half - from)}
          height={wide * shown.core}
          fill={CORE}
        />
      )}
      <path d={`M${-half},${-wall}H${half}M${-half},${wall}H${half}`} stroke="currentColor" strokeWidth={3} />
      {!doing.open && <path d={`M${half + 3},${-wall - 3}V${wall + 3}`} stroke="currentColor" strokeWidth={6} />}
      {doing.jolted && (
        <path
          d={`M-24,${arrow}H24M15,${arrow - 7}L24,${arrow}L15,${arrow + 7}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}

/** The pull at the wall as a bar, dashed what a jolt adds, and the two lines it has to pass. */
function PullBar({ shown }: { shown: KetchupFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, pa: number) => `${t(`experiments.ketchup.scene.${key}`)} ${formatNumber(pa, 1, locale)} Pa`;
  const { left, right, top, base, words } = BAR;
  const most = 1.15 * Math.max(shown.start_pa, shown.jolted_pa);
  const y = (pa: number) => base - (pa / most) * (base - top);
  const [start, flow] = [y(shown.start_pa), y(FLOW_PA)];
  return (
    <g fontSize={12} className="fill-current">
      <text x={left - 6} y={18} fontWeight={600}>
        {t("experiments.ketchup.scene.heading")}
      </text>
      <rect
        x={left}
        y={y(shown.weight_pa)}
        width={right - left}
        height={base - y(shown.weight_pa)}
        fill={hue(PULL_HUE)}
      />
      <rect
        x={left}
        y={y(shown.jolted_pa)}
        width={right - left}
        height={y(shown.weight_pa) - y(shown.jolted_pa)}
        fill="none"
        stroke={hue(PULL_HUE)}
        strokeDasharray="4 3"
      />
      <path d={`M${left - 8},${base}H${right + 8}`} stroke="currentColor" />
      <path d={`M${left - 8},${start}H${words + 118}`} stroke={hue(NEED_HUE)} strokeWidth={2} />
      <path d={`M${left - 8},${flow}H${words + 118}`} stroke={hue(NEED_HUE)} strokeWidth={2} strokeDasharray="4 3" />
      <text x={words} y={start - 5}>
        {s("start", shown.start_pa)}
      </text>
      <text x={words} y={flow + 13}>
        {s("keep", FLOW_PA)}
      </text>
      <text x={left - 6} y={240}>
        {s("weight", shown.weight_pa)}
      </text>
      <text x={left - 6} y={257}>
        {s("jolted", shown.jolted_pa)}
      </text>
    </g>
  );
}

/**
 * The tube over a plate, turned as the reader set it: closed, open and holding, or running out, the core that moves as
 * one piece paler; beside it the pull at the wall against what it takes. `clock` is the time shown under the plate.
 */
export function SceneView({
  tube,
  shown,
  doing,
  clock,
}: {
  tube: Tube;
  shown: KetchupFigures;
  doing: Doing;
  clock: string;
}) {
  const { t } = useTranslation();
  const turn = (tube.tilt_deg * Math.PI) / 180;
  const mouth = { x: SCENE.x + SCENE.half * Math.cos(turn), y: SCENE.y + SCENE.half * Math.sin(turn) };
  const share = tube.diameter_mm / WIDEST;
  // The puddle grows as a heap that keeps its shape: its width with the cube root of what is out.
  const puddle = doing.out > 0 ? 10 + 34 * Math.cbrt(Math.min(1, doing.out * share ** 2)) : 0;
  const stream = Math.max(3, tube.diameter_mm * PX_PER_MM * 0.7);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.ketchup.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {doing.flowing && doing.out < 1 && (
        <rect x={mouth.x - stream / 2} y={mouth.y} width={stream} height={SCENE.plate - mouth.y} rx={2} fill={RED} />
      )}
      {puddle > 0 && (
        <path
          d={`M${mouth.x - puddle},${SCENE.plate}Q${mouth.x},${SCENE.plate - 0.9 * puddle} ${mouth.x + puddle},${SCENE.plate}Z`}
          fill={RED}
        />
      )}
      <path d={`M40,${SCENE.plate + 1.5}H250`} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
      <TubeView tube={tube} shown={shown} doing={doing} />
      <text x={40} y={SCENE.plate + 20} fontSize={12} className="fill-current">
        {clock}
      </text>
      <PullBar shown={shown} />
    </svg>
  );
}

/** Both charts in their own units. */
const CHART = { width: 360, height: 212, left: 44, right: 350, top: 24, base: 176 } as const;
const AXES = `M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`;
const across = (part: number) => CHART.left + part * (CHART.right - CHART.left);
const upwards = (part: number) => CHART.base - part * (CHART.base - CHART.top);
const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${across(x).toFixed(1)},${upwards(y).toFixed(1)}`).join(" ");

/** The tubes on the chart, mm, and its speeds, mm/s, five decades. */
const WIDTHS = { from: 8, to: WIDEST, ticks: [8, 12, 16, 20, 24, 28] } as const;
const SPEEDS = { least: 0.01, decades: 5, ticks: [0.01, 0.1, 1, 10, 100, 1000] } as const;

/**
 * How fast the ketchup flows in tubes of every width at the reader's tilt: dashed where it does so only once loose, solid
 * where it comes by itself, and the jump from nothing between them.
 */
export function WidthChart({ tube, shown }: { tube: Tube; shown: KetchupFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.ketchup.chart.${key}`);
  const along = Math.sin((tube.tilt_deg * Math.PI) / 180);
  const x = (mm: number) => (mm - WIDTHS.from) / (WIDTHS.to - WIDTHS.from);
  const y = (mm: number) => Math.log10((1000 * speedMS(mm, wallPa(mm, along))) / SPEEDS.least) / SPEEDS.decades;
  const curve = (from: number, to: number) =>
    Array.from({ length: 61 }, (_, k) => from + (k / 60) * (to - from))
      .filter((mm) => speedMS(mm, wallPa(mm, along)) * 1000 >= SPEEDS.least)
      .map((mm) => [x(mm), y(mm)] as const);
  const jump = Math.min(WIDTHS.to, Math.max(WIDTHS.from, shown.widest_mm ?? WIDTHS.to));
  const inside = shown.widest_mm !== null && shown.widest_mm > WIDTHS.from && shown.widest_mm < WIDTHS.to;
  const seen =
    tube.diameter_mm >= WIDTHS.from && tube.diameter_mm <= WIDTHS.to && 1000 * shown.speed_m_s >= SPEEDS.least;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ketchup.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={AXES} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <g fontSize={10} className="fill-current">
        {WIDTHS.ticks.map((mm) => (
          <text key={mm} x={across(x(mm))} y={CHART.base + 13} textAnchor={mm === WIDTHS.to ? "end" : "middle"}>
            {mm}
          </text>
        ))}
        {SPEEDS.ticks.map((speed, k) => (
          <text key={speed} x={CHART.left - 5} y={upwards(k / SPEEDS.decades) + 3.5} textAnchor="end">
            {formatSig(speed, locale, 1)}
          </text>
        ))}
        <text x={6} y={11}>
          {c("up")}
        </text>
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {c("along")}
        </text>
      </g>
      {inside && (
        <path
          d={`M${across(x(jump)).toFixed(1)},${CHART.top}V${CHART.base}`}
          stroke={hue(NEED_HUE)}
          strokeDasharray="2 3"
        />
      )}
      <polyline
        points={line(curve(WIDTHS.from, jump))}
        fill="none"
        stroke={hue(PULL_HUE)}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      {jump < WIDTHS.to && (
        <polyline points={line(curve(jump, WIDTHS.to))} fill="none" stroke={hue(PULL_HUE)} strokeWidth={2.6} />
      )}
      {seen && <circle cx={across(x(tube.diameter_mm))} cy={upwards(y(tube.diameter_mm))} r={5} fill={hue(PULL_HUE)} />}
    </svg>
  );
}

/** The trick's chart ends a little above the ketchup's speed under twice the push. */
const ABOVE = 1.12;

/** The speed over the push for the page's tube: the ketchup, and a syrup that flows as fast as it under one weight. */
export function PushChart({ tube }: { tube: Tube }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.ketchup.push.${key}`);
  const { single_m_s: single, double_m_s: double } = doubled(tube.diameter_mm);
  const most = ABOVE * double;
  const speed = (push: number) => speedMS(tube.diameter_mm, wallPa(tube.diameter_mm, push));
  const curve = Array.from({ length: 81 }, (_, k) => k / 40).map((push) => [push / 2, speed(push) / most] as const);
  const mm = (v: number) => `${formatNumber(1000 * v, v < 0.01 ? 1 : 0, locale)} mm/s`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ketchup.view_push")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={AXES} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <g fontSize={10} className="fill-current">
        {[0, 1, 2].map((push) => (
          <text key={push} x={across(push / 2)} y={CHART.base + 13} textAnchor={push === 2 ? "end" : "middle"}>
            {push}
          </text>
        ))}
        {[0, 50, 100, 150].map((v) => (
          <text key={v} x={CHART.left - 5} y={upwards(v / 1000 / most) + 3.5} textAnchor="end">
            {v}
          </text>
        ))}
        <text x={6} y={11}>
          {c("up")}
        </text>
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {c("along")}
        </text>
        <text x={CHART.right - 32} y={upwards(1 / ABOVE) + 3} textAnchor="end">
          {`${c("ketchup")} ${mm(double)}`}
        </text>
        <text x={CHART.right} y={upwards((2 * single) / most) - 5} textAnchor="end">
          {`${c("syrup")} ${mm(2 * single)}`}
        </text>
      </g>
      <polyline
        points={line([
          [0, 0],
          [1, (2 * single) / most],
        ])}
        fill="none"
        stroke={hue(NEED_HUE)}
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      <polyline points={line(curve)} fill="none" stroke={hue(PULL_HUE)} strokeWidth={2.4} />
      <circle cx={across(0.5)} cy={upwards(single / most)} r={3.5} fill={hue(PULL_HUE)} />
      <circle cx={across(1)} cy={upwards(1 / ABOVE)} r={3.5} fill={hue(PULL_HUE)} />
    </svg>
  );
}
