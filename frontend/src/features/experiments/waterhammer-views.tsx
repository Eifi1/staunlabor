/**
 * The drawings of the page of the blow in the water pipe: `PipeView`, the pipe from the main to the tap with its pressure and
 * flow and under it the pressure at the tap over the time, and `ClosingChart`, the surge over the tap's time. The page
 * (`waterhammer-page.tsx`) holds the state and the play, `waterhammer-sections.tsx` the text. Every number drawn is the
 * port's (`simulate/waterhammer.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BOUNDS, REACHES, surgeBar, VAPOUR_BAR, type HammerFigures, type Pipe, type Run } from "./simulate/waterhammer";
import { STAGE, VIEW_FRAME } from "./stage";

const HIGH_HUE = 2;
const LOW_HUE = 3;

/** The scene in its own units: over the pipe its pressure as a line, the pipe, the flow's arrows, then the trace. */
const SCENE = { width: 560, height: 346, left: 46, right: 506 };
const PROFILE = { top: 30, bottom: 88 };
const PIPE = { top: 98, bottom: 118, arrows: 134 };
const TRACE = { top: 178, bottom: 310, right: 546 };
/** Nodes that carry an arrow, and an arrow's length for the water's speed at the start. */
const ARROWS = [3, 8, 13, 18, 23, 28];
const ARROW = 26;
/** The trace has at most about so many points. */
const POINTS = 2000;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** A round step that cuts `span` into four to ten parts. */
function roundStep(span: number): number {
  const ten = 10 ** Math.floor(Math.log10(span / 4));
  return ([5, 2, 1].find((k) => k * ten <= span / 4) ?? 1) * ten;
}

const nodeX = (i: number) => SCENE.left + (i / REACHES) * (SCENE.right - SCENE.left);

interface SceneProps {
  pipe: Pipe;
  run: Run;
  f: HammerFigures;
  /** The step shown. */
  at: number;
}

/** The pipe itself, coloured by how far its pressure is from the main's, with the water's arrows under it. */
function PipeBody({ pipe, run, f, at }: SceneProps) {
  const hue = useChartHue();
  const bar = run.bar[at];
  const flow = run.flow[at];
  // The fall can go no further than to vapour, so it has a scale of its own.
  const fall = Math.min(f.surge_bar, pipe.main_bar - VAPOUR_BAR);
  const cell = (SCENE.right - SCENE.left) / REACHES;
  const middle = (PIPE.top + PIPE.bottom) / 2;
  return (
    <g>
      {Array.from({ length: REACHES }, (_, i) => {
        const over = (bar[i] + bar[i + 1]) / 2 - pipe.main_bar;
        const share = clamp(over > 0 ? over / f.surge_bar : -over / fall, 0, 1);
        return (
          <rect
            key={i}
            x={nodeX(i)}
            y={PIPE.top}
            width={cell + 0.3}
            height={PIPE.bottom - PIPE.top}
            fill={hue(over > 0 ? HIGH_HUE : LOW_HUE)}
            fillOpacity={0.75 * share}
          />
        );
      })}
      <path
        d={`M${SCENE.left} ${PIPE.top} H${SCENE.right} M${SCENE.left} ${PIPE.bottom} H${SCENE.right}`}
        stroke="currentColor"
        strokeWidth={2}
      />
      <path
        d={`M${SCENE.left} ${PIPE.top} V${PROFILE.top} H16 V${PIPE.arrows + 12} H${SCENE.left} V${PIPE.bottom}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <rect x={SCENE.right} y={PIPE.top - 6} width={14} height={PIPE.bottom - PIPE.top + 12} className="fill-current" />
      {run.gap_mm[at] > 0 && (
        <ellipse
          cx={SCENE.right - 6}
          cy={middle}
          rx={5}
          ry={8}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={1.5}
        />
      )}
      {ARROWS.map((i) => {
        const half = (clamp(flow[i] / pipe.speed_m_s, -1.3, 1.3) * ARROW) / 2;
        if (Math.abs(half) < 1.5)
          return <circle key={i} cx={nodeX(i)} cy={PIPE.arrows} r={2} className="fill-current" />;
        const x = nodeX(i);
        const head = Math.sign(half) * Math.min(5, Math.abs(half));
        // The head shrinks with the arrow: a full one on a short shaft reads as a bracket.
        const wing = Math.min(4, Math.abs(half));
        return (
          <path
            key={i}
            d={`M${x - half} ${PIPE.arrows} H${x + half} m${-head} ${-wing} l${head} ${wing} l${-head} ${wing}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
          />
        );
      })}
    </g>
  );
}

/** The pressure along the pipe, as a line over it, the main's dashed. */
function Profile({ pipe, run, f, at }: SceneProps) {
  const hue = useChartHue();
  const { t } = useTranslation();
  const locale = useLocale();
  const y = (bar: number) =>
    PROFILE.bottom - ((bar - VAPOUR_BAR) / (f.highest_bar - VAPOUR_BAR)) * (PROFILE.bottom - PROFILE.top);
  const s = (key: string, bar: number) =>
    t(`experiments.waterhammer.scene.${key}`, { bar: formatNumber(bar, 1, locale) });
  return (
    <g>
      <text x={6} y={17} fontSize={15} className="fill-current">
        {s("main", pipe.main_bar)}
      </text>
      <text x={SCENE.width - 8} y={17} fontSize={15} fontWeight={600} textAnchor="end" className="fill-current">
        {s("tap", run.bar[at][REACHES])}
      </text>
      <line
        x1={SCENE.left}
        y1={y(pipe.main_bar)}
        x2={SCENE.right}
        y2={y(pipe.main_bar)}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="3 4"
      />
      <polyline
        points={run.bar[at].map((bar, i) => `${nodeX(i).toFixed(1)},${y(bar).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(HIGH_HUE)}
        strokeWidth={2}
      />
    </g>
  );
}

/** The pressure at the tap over the time, drawn as far as the step `at`; grey while the tap is shutting. */
function Trace({ pipe, run, f, at }: SceneProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const steps = run.bar.length - 1;
  const span = steps * run.step_ms;
  const { top, bottom, right } = TRACE;
  const { left } = SCENE;
  const x = (ms: number) => left + (ms / span) * (right - left);
  const high = f.highest_bar;
  const y = (bar: number) => bottom - ((bar - VAPOUR_BAR) / (high - VAPOUR_BAR)) * (bottom - top);
  const stride = Math.ceil(steps / POINTS);
  const points = useMemo(() => {
    const list: string[] = [];
    for (let k = 0; k <= steps; k += stride) {
      const px = left + (k / steps) * (right - left);
      const py = bottom - ((run.bar[k][REACHES] - VAPOUR_BAR) / (high - VAPOUR_BAR)) * (bottom - top);
      list.push(`${px.toFixed(1)},${py.toFixed(1)}`);
    }
    return list;
  }, [run, steps, stride, high, left, right, top, bottom]);
  const barStep = roundStep(high - VAPOUR_BAR);
  const bars = Array.from({ length: Math.floor(high / barStep + 1e-9) + 1 }, (_, i) => i * barStep);
  const msStep = roundStep(span);
  const times = Array.from({ length: Math.floor(span / msStep + 1e-9) + 1 }, (_, i) => i * msStep);
  const digits = (step: number) => Math.max(0, -Math.floor(Math.log10(step)));
  return (
    <g>
      <rect
        x={left}
        y={top}
        width={x(pipe.close_ms) - left}
        height={bottom - top}
        fill="currentColor"
        fillOpacity={0.12}
      />
      <text x={6} y={top - 10} fontSize={15} className="fill-current">
        {t("experiments.waterhammer.scene.pressure")}
      </text>
      <text x={right} y={top - 10} fontSize={15} textAnchor="end" className="fill-current">
        {`${formatNumber(at * run.step_ms, 0, locale)} ms`}
      </text>
      <path d={`M${left} ${top} V${bottom} H${right}`} fill="none" stroke="currentColor" />
      {bars.map((bar) => (
        <g key={bar}>
          <line x1={left} y1={y(bar)} x2={right} y2={y(bar)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={left - 5} y={y(bar) + 4} fontSize={14} textAnchor="end" className="fill-current">
            {formatNumber(bar, digits(barStep), locale)}
          </text>
        </g>
      ))}
      {times.map((ms) => (
        <text key={ms} x={x(ms)} y={bottom + 14} fontSize={14} textAnchor="middle" className="fill-current">
          {formatNumber(ms, digits(msStep), locale)}
        </text>
      ))}
      <text x={right} y={SCENE.height - 6} fontSize={14} textAnchor="end" className="fill-current">
        {t("experiments.waterhammer.scene.time")}
      </text>
      <polyline
        points={points.slice(0, Math.floor(at / stride) + 1).join(" ")}
        fill="none"
        stroke={hue(HIGH_HUE)}
        strokeWidth={2}
      />
    </g>
  );
}

/** The pipe at the step `at` of its run, and the pressure at the tap until then. */
export function PipeView(props: SceneProps) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.waterhammer.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <PipeBody {...props} />
      <Profile {...props} />
      <Trace {...props} />
    </svg>
  );
}

const CHART = { width: 320, height: 200, left: 30, right: 306, top: 34, base: 164, most: 21 };
/** A blink's length at its short end, ms. */
const BLINK_MS = 100;
const SAMPLES = 160;

/** The surge over the time the tap takes, in copper and in soft plastic: flat, then falling, and the same for both. */
export function ClosingChart({ pipe }: { pipe: Pipe }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.waterhammer.chart.${key}`);
  const [low, high] = BOUNDS.close_ms;
  const x = (ms: number) => CHART.left + (Math.log(ms / low) / Math.log(high / low)) * (CHART.right - CHART.left);
  const y = (bar: number) => CHART.base - (bar / CHART.most) * (CHART.base - CHART.top);
  const curves = [{ material: "copper", hue: HIGH_HUE } as const, { material: "pe", hue: LOW_HUE } as const];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.waterhammer.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CHART.left} ${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {[0, 5, 10, 15, 20].map((bar) => (
        <text key={bar} x={CHART.left - 4} y={y(bar) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {bar}
        </text>
      ))}
      {[1, 10, 100, 500].map((ms) => (
        <text key={ms} x={x(ms)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(ms, 0, locale)}
        </text>
      ))}
      <line
        x1={x(BLINK_MS)}
        y1={CHART.top}
        x2={x(BLINK_MS)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <text x={x(BLINK_MS)} y={CHART.top - 6} fontSize={9} textAnchor="middle" className="fill-current">
        {c("blink")}
      </text>
      {curves.map(({ material, hue: of }) => {
        const points = Array.from({ length: SAMPLES + 1 }, (_, i) => {
          const close_ms = clamp(low * (high / low) ** (i / SAMPLES), low, high);
          return `${x(close_ms).toFixed(1)},${y(surgeBar({ ...pipe, material, close_ms })).toFixed(1)}`;
        });
        return (
          <g key={material}>
            <polyline points={points.join(" ")} fill="none" stroke={hue(of)} strokeWidth={2} />
            <text
              x={CHART.left + 6}
              y={y(surgeBar({ ...pipe, material, close_ms: low })) + (material === "copper" ? 12 : -5)}
              fontSize={9}
              className="fill-current"
            >
              {c(material)}
            </text>
          </g>
        );
      })}
      <text x={4} y={12} fontSize={9} className="fill-current">
        {c("surge")}
      </text>
      <text x={CHART.right} y={CHART.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {c("close")}
      </text>
    </svg>
  );
}
