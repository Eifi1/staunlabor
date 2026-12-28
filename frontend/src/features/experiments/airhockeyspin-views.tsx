/**
 * The drawings of the hit that turns: `SceneView`, `EnergyView`, `PlaceChart`.
 *
 * The page (`airhockeyspin-page.tsx`) holds the state and the play, `airhockeyspin-sections.tsx` the text below it, and this file the
 * drawings. Each view's own comment says what it shows. Every speed, turn and energy drawn is the port's (`simulate/airhockeyspin.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { blow, TRACK_MM, WIDE_MM, type Blow, type Setup } from "./simulate/airhockeyspin";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** The scene in its own units: two lanes, one above the other, the line both start from and the finish. */
const SCENE = {
  width: 480,
  height: 278,
  start: 84,
  finish: 424,
  lanes: [76, 196],
  names: [28, 148],
  font: 14,
} as const;
const PX = (SCENE.finish - SCENE.start) / TRACK_MM;
/** Half the body's width, and half the ledge's or the bar's thickness, drawn. */
const HALF = (WIDE_MM / 2) * PX;
const LEDGE = 4;
/** How far back the faster hammer is drawn before the blow. */
const BACK = 32;
const GROUND = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;

/** The body seen from above, its ledge (or the bar) upright at the start, the struck place marked; turned against the clock. */
function Body({
  x,
  y,
  turns,
  shape,
  struck,
  colour,
}: Record<"x" | "y" | "turns" | "struck", number> & Pick<Setup, "shape"> & { colour: string }) {
  return (
    <g transform={`translate(${x.toFixed(2)} ${y}) rotate(${(-360 * turns).toFixed(2)})`}>
      {shape === "disc" && <circle r={HALF} fill={colour} fillOpacity={0.25} stroke={colour} strokeWidth={1.5} />}
      <rect x={-LEDGE} y={-HALF} width={2 * LEDGE} height={2 * HALF} rx={2} fill={colour} />
      <circle cx={-LEDGE} cy={struck * PX} r={4.5} fill="currentColor" />
      <circle r={2.5} fill="var(--bg-surface-2)" />
    </g>
  );
}

/** A hammer coming from the left, its face at `x`; faint once it has struck. */
function Mallet({ x, y, done }: { x: number; y: number; done: boolean }) {
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`} opacity={done ? 0.35 : 1}>
      <line x1={-60} y1={0} x2={-10} y2={0} stroke="currentColor" strokeWidth={3} />
      <rect x={-13} y={-6} width={13} height={12} rx={2} fill="currentColor" />
    </g>
  );
}

/**
 * Both bodies from above, the upper one struck in its middle, the lower one beside it. `run` is the time in shares of what the upper one
 * takes for the track: before 0 the hammers come, at 1 the upper body is there.
 */
export function SceneView({
  setup,
  blows,
  run,
  lead,
}: {
  setup: Setup;
  blows: readonly [Blow, Blow];
  run: number;
  lead: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.airhockeyspin.scene.${key}`, o);
  const fastest = Math.max(...blows.map((b) => b.hammer_cm_s));
  const seconds = Math.max(0, run) * blows[0].track_s;
  const names = [s("middle"), s("beside", { offset: `${formatNumber(setup.offset_mm, 0, locale)}${NBSP}mm` })];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.airhockeyspin.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {/* In two pieces, clear of the lower lane's words. */}
      {[SCENE.start, SCENE.finish].map((x) => (
        <path
          key={x}
          d={`M${x},38 V126 M${x},158 V242`}
          stroke="currentColor"
          strokeOpacity={0.45}
          strokeDasharray="4 4"
        />
      ))}
      {blows.map((after, i) => {
        const y = SCENE.lanes[i];
        const struck = i === 0 ? 0 : setup.offset_mm;
        const way = Math.max(0, run) * (blows[0].track_s / after.track_s);
        const x = SCENE.start + way * TRACK_MM * PX;
        const back = Math.max(0, -run / lead) * BACK * (after.hammer_cm_s / fastest);
        return (
          <g key={i === 0 ? "middle" : "beside"} data-testid={`lane-${i}`} data-way={way.toFixed(4)}>
            <line x1={SCENE.start} y1={y} x2={x} y2={y} stroke={hue(i)} strokeWidth={2} />
            <Body x={x} y={y} turns={way * after.turns} shape={setup.shape} struck={struck} colour={hue(i)} />
            <Mallet x={SCENE.start - LEDGE - back} y={y + struck * PX} done={run > 0} />
            <g fontSize={SCENE.font} className="fill-current" {...GROUND}>
              <text x={12} y={SCENE.names[i]}>
                {names[i]}
              </text>
              <text x={SCENE.width - 12} y={SCENE.names[i]} textAnchor="end" className="tabular-nums">
                {`${formatNumber(run > 0 ? after.flight_cm_s : 0, 1, locale)}${NBSP}cm/s`}
              </text>
            </g>
          </g>
        );
      })}
      <g fontSize={SCENE.font} className="fill-current">
        <text x={SCENE.start} y={262} textAnchor="middle" className="tabular-nums">
          {`${formatNumber(seconds, 2, locale)}${NBSP}s`}
        </text>
        <text x={SCENE.finish} y={262} textAnchor="middle">
          {`${formatNumber(TRACK_MM / 10, 0, locale)}${NBSP}cm`}
        </text>
      </g>
    </svg>
  );
}

/** Where a hammer's energy is after the blow: the word in the catalogue, the figure, its colour (none of the two bodies'), how strongly filled. */
const PARTS = [
  { key: "flight", figure: "flight_mj", hue: 2, opacity: 1 },
  { key: "spin", figure: "spin_mj", hue: 3, opacity: 1 },
  { key: "kept", figure: "kept_mj", hue: 4, opacity: 0.55 },
  { key: "heat", figure: "heat_mj", hue: 5, opacity: 0.55 },
] as const;
const BARS = {
  width: 480,
  height: 212,
  left: 12,
  right: 468,
  rows: [30, 88],
  bar: 20,
  legend: [150, 178, 14, 246],
  font: 14,
} as const;

/** Both hammers' energy as bars of one scale, each divided into where it has gone. */
export function EnergyView({ blows }: { blows: readonly [Blow, Blow] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const e = (key: string, o?: Record<string, string>) => t(`experiments.airhockeyspin.energy.${key}`, o);
  const wholes = blows.map((b) => PARTS.reduce((sum, { figure }) => sum + b[figure], 0));
  const scale = (BARS.right - BARS.left) / Math.max(...wholes);
  const [first, second, left, middle] = BARS.legend;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.airhockeyspin.view_energy")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={BARS.font} className="fill-current">
        {blows.map((after, i) => {
          const starts = PARTS.map((_, k) => PARTS.slice(0, k).reduce((sum, { figure }) => sum + after[figure], 0));
          const energy = `${formatNumber(wholes[i], wholes[i] < 10 ? 2 : 1, locale)}${NBSP}mJ`;
          return (
            <g key={i === 0 ? "middle" : "beside"}>
              <text x={BARS.left} y={BARS.rows[i] - 7}>
                {e(i === 0 ? "middle" : "beside", { energy })}
              </text>
              {PARTS.map(({ key, figure, hue: at, opacity }, k) => (
                <rect
                  key={key}
                  data-testid={`energy-${i}-${key}`}
                  x={BARS.left + scale * starts[k]}
                  y={BARS.rows[i]}
                  width={scale * after[figure]}
                  height={BARS.bar}
                  fill={hue(at)}
                  fillOpacity={opacity}
                />
              ))}
            </g>
          );
        })}
        {PARTS.map(({ key, hue: at, opacity }, k) => {
          const x = k % 2 === 0 ? left : middle;
          const y = k < 2 ? first : second;
          return (
            <g key={key}>
              <rect x={x} y={y - 11} width={13} height={13} fill={hue(at)} fillOpacity={opacity} />
              <text x={x + 20} y={y}>
                {e(key)}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** The chart of the trick, in its own units; the lines' names stand in two rows above it. */
const CHART = { width: 360, height: 262, left: 48, right: 346, top: 58, base: 212, font: 12 } as const;
const HAMMERS_G = [2, 100, 500] as const;
const DASHES = ["8 4", "3 3", "10 3 2 3"] as const;
const PLACES = 45;

/** How fast the centre flies by the place of the blow, as a share of the blow in the middle: by the same push, and by three hammers' same swing. */
export function PlaceChart({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.airhockeyspin.chart.${key}`, o);
  const { left, right, top, base, font } = CHART;
  const x = (mm: number) => left + (mm / PLACES) * (right - left);
  const y = (share: number) => base - share * (base - top);
  const curves = useMemo(() => {
    const shares = (s: Setup) =>
      Array.from({ length: PLACES + 1 }, (_, mm) => blow(s, mm).flight_cm_s / blow(s, 0).flight_cm_s);
    const swings = HAMMERS_G.map((hammer_g) => ({
      hammer_g,
      shares: shares({ ...start, way: "swing", hammer_g }),
    }));
    return [{ hammer_g: null, shares: shares({ ...start, way: "push" }) }, ...swings];
  }, [start]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.airhockeyspin.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <g fontSize={font} className="fill-current">
        {[0, 0.5, 1].map((share) => (
          <g key={share}>
            <line x1={left} y1={y(share)} x2={right} y2={y(share)} stroke="currentColor" strokeOpacity={0.2} />
            <text x={left - 5} y={y(share) + 4} textAnchor="end">
              {`${formatNumber(100 * share, 0, locale)}${NBSP}%`}
            </text>
          </g>
        ))}
        {[0, 15, 30, 45].map((mm) => (
          <text key={mm} x={x(mm)} y={base + 16} textAnchor="middle">
            {mm}
          </text>
        ))}
        <text x={right} y={base + 36} textAnchor="end">
          {c("axis")}
        </text>
      </g>
      {curves.map(({ hammer_g, shares }, i) => {
        const at = { x: i % 2 === 0 ? 10 : 190, y: i < 2 ? 18 : 38 };
        const line = { stroke: hue(i), strokeWidth: 2.5, strokeDasharray: i === 0 ? undefined : DASHES[i - 1] };
        return (
          <g key={hammer_g ?? "push"}>
            <line x1={at.x} y1={at.y - 4} x2={at.x + 26} y2={at.y - 4} {...line} />
            <text x={at.x + 32} y={at.y} fontSize={font} className="fill-current">
              {hammer_g === null ? c("push") : c("swing", { mass: `${formatNumber(hammer_g, 0, locale)}${NBSP}g` })}
            </text>
            <polyline
              points={shares.map((share, mm) => `${x(mm).toFixed(1)},${y(share).toFixed(1)}`).join(" ")}
              fill="none"
              {...line}
            />
          </g>
        );
      })}
    </svg>
  );
}
