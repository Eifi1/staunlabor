/**
 * The drawings of the squid as a rocket: `SceneView`, `SpeedView`, `TrickView`.
 *
 * The page (`squidjet-page.tsx`) holds the state and the play, `squidjet-sections.tsx` the text below it, and this file the drawings. Each
 * view's own comment says what it shows. Every number drawn is the port's (`simulate/squidjet.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BODY_KG,
  CYCLE_S,
  SQUEEZE_S,
  WATCH_S,
  figures,
  type Moment,
  type Phase,
  type Swim,
  type SwimFigures,
} from "./simulate/squidjet";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 1;
const SPEED_HUE = 2;

/** The close view in its own units: the squid's length, where its tail's tip and its middle line stand, and the ruler. */
const SCENE = { width: 360, height: 206, long: 130, tip: 320, mid: 96, ruler: 176 };
/** Half the empty body's thickness, a tenth of its length, and the longest arrow. */
const HALF = SCENE.long / 10;
const ARROW = 92;
/** Specks in the water, drawn anew after each width of the drawing. */
const SPECKS = [
  [12, 30],
  [48, 122],
  [77, 64],
  [104, 148],
  [131, 18],
  [158, 82],
  [190, 136],
  [214, 34],
  [243, 158],
  [268, 12],
  [297, 132],
  [331, 52],
  [350, 112],
] as const;

/** `v` brought into 0 to `span`. */
const wrapped = (v: number, span: number) => v - span * Math.floor(v / span);

/** The squid from the side, a sketch, tail to the right: mantle with the water in it, fins, head, arms and the funnel under the head. */
function Squid({ swollen, inside }: { swollen: number; inside: number }) {
  const hue = useChartHue();
  const { tip, mid } = SCENE;
  const h = HALF * swollen;
  const neck = tip - 76;
  return (
    <g stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round">
      <path
        d={`M${tip - 3},${mid} L${tip - 26},${mid - 27} L${tip - 42},${mid - 0.7 * h} Z`}
        fill="var(--bg-surface-2)"
      />
      <path
        d={`M${tip - 3},${mid} L${tip - 26},${mid + 27} L${tip - 42},${mid + 0.7 * h} Z`}
        fill="var(--bg-surface-2)"
      />
      {/* The arms trail behind the head. */}
      <path
        fill="none"
        d={[-7, -3, 1, 5]
          .map((y) => `M${neck - 15},${mid + y} Q${neck - 34},${mid + 1.9 * y} ${tip - SCENE.long},${mid + 1.2 * y}`)
          .join(" ")}
      />
      <path
        d={`M${neck + 4},${mid + 0.5 * h} L${neck - 18},${mid + 10} L${neck - 18},${mid + 15} L${neck + 6},${mid + 0.9 * h} Z`}
        fill="var(--bg-surface-2)"
      />
      <path
        d={`M${tip},${mid} C${tip - 16},${mid - 0.9 * h} ${tip - 42},${mid - 1.15 * h} ${neck},${mid - 0.85 * h} L${neck},${mid + 0.85 * h} C${tip - 42},${mid + 1.15 * h} ${tip - 16},${mid + 0.9 * h} ${tip},${mid} Z`}
        fill="var(--bg-surface-2)"
      />
      <ellipse
        cx={neck + 33}
        cy={mid}
        rx={31 * Math.sqrt(inside)}
        ry={0.8 * h * Math.sqrt(inside)}
        fill={hue(WATER_HUE)}
        fillOpacity={0.6}
        stroke="none"
      />
      <ellipse cx={neck - 7} cy={mid} rx={10} ry={9} fill="var(--bg-surface-2)" />
      <circle cx={neck - 8} cy={mid - 2} r={2.6} className="fill-current" stroke="none" />
    </g>
  );
}

/** The ruler that slides past: a mark a body length, numbered from the start. */
function Ruler({ lengths }: { lengths: number }) {
  const { width, tip, long, ruler } = SCENE;
  const first = Math.max(0, Math.ceil(lengths - tip / long));
  const last = Math.floor(lengths + (width - tip) / long);
  const marks = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  return (
    <g>
      <line x1={0} x2={width} y1={ruler} y2={ruler} stroke="currentColor" strokeOpacity={0.6} />
      {marks.map((n) => {
        const x = tip - (lengths - n) * long;
        return (
          <g key={n}>
            <line x1={x} x2={x} y1={ruler - 6} y2={ruler + 6} stroke="currentColor" strokeWidth={n === 0 ? 3 : 1.4} />
            <text x={x} y={ruler + 21} fontSize={12} textAnchor="middle" className="fill-current">
              {n}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/**
 * The squid near to, as somebody sees it who swims along: the water in its mantle, the jet while it squeezes, two arrows while it draws water in,
 * its speed as an arrow over it, and the ruler in body lengths that slides past below.
 */
export function SceneView({ shown, now, phase }: { shown: SwimFigures; now: Moment; phase: Phase | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, tip, mid, long } = SCENE;
  const lengths = now.way_m / shown.length_m;
  const carried = now.load_kg / BODY_KG;
  const neck = tip - 76;
  const arrow = 230 + (ARROW * now.speed_m_s) / shown.top_m_s;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.squidjet.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {SPECKS.map(([x, y]) => (
        <circle
          key={x}
          cx={wrapped(x - lengths * long, width)}
          cy={y}
          r={1.4}
          className="fill-current"
          opacity={0.45}
        />
      ))}
      {phase === "squeeze" && (
        <polygon
          points={`${neck - 19},${mid + 10} ${neck - 19},${mid + 15} 8,${mid + 27} 8,${mid - 1}`}
          fill={hue(WATER_HUE)}
          fillOpacity={0.6}
        />
      )}
      {phase === "refill" && (
        <path
          d={`M${neck - 24},${mid - 30} L${neck - 3},${mid - 15} m-9,-1 l9,1 l-4,-8 M${neck - 24},${mid + 36} L${neck - 3},${mid + 21} m-9,1 l9,-1 l-4,8`}
          fill="none"
          stroke={hue(WATER_HUE)}
          strokeWidth={2.4}
        />
      )}
      <Squid swollen={Math.sqrt(1 + carried)} inside={carried} />
      {now.speed_m_s > 0 && (
        <g>
          <line x1={230} x2={arrow} y1={48} y2={48} stroke={hue(SPEED_HUE)} strokeWidth={3} />
          <polygon points={`${arrow + 9},48 ${arrow},43 ${arrow},53`} fill={hue(SPEED_HUE)} />
        </g>
      )}
      <text x={230} y={36} fontSize={13} className="fill-current">
        {`${formatNumber(now.speed_m_s, 1, locale)}\u00a0m/s`}
      </text>
      <text x={8} y={SCENE.ruler - 12} fontSize={12} className="fill-current">
        {t("experiments.squidjet.ruler")}
      </text>
      <Ruler lengths={lengths} />
    </svg>
  );
}

/** The charts' frame in their own units. */
const CHART = { width: 360, height: 210, left: 40, right: 348, top: 28, base: 164 };
const STEP_SIZES = [0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5] as const;

/** Both axes, their numbers and their names. */
function Axes(a: {
  up: readonly number[];
  along: readonly number[];
  y: (v: number) => number;
  x: (v: number) => number;
  digits: number;
  upName: string;
  alongName: string;
}) {
  const locale = useLocale();
  return (
    <g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {a.up.map((v) => (
        <text key={v} x={CHART.left - 6} y={a.y(v) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(v, a.digits, locale)}
        </text>
      ))}
      {a.along.map((v) => (
        <text key={v} x={a.x(v)} y={CHART.base + 16} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={6} y={16} fontSize={11} className="fill-current">
        {a.upName}
      </text>
      <text x={CHART.right} y={CHART.base + 34} fontSize={11} textAnchor="end" className="fill-current">
        {a.alongName}
      </text>
    </g>
  );
}

/** The speed over the 3 s, the squeezes shaded; what has passed is drawn strongly, with a dot at the moment shown above. */
export function SpeedView({ swim, shown, path, now }: { swim: Swim; shown: SwimFigures; path: Moment[]; now: Moment }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const step = STEP_SIZES.find((s) => shown.top_m_s / s <= 4) ?? STEP_SIZES[STEP_SIZES.length - 1];
  const rows = Math.ceil(shown.top_m_s / step);
  const x = (s: number) => CHART.left + (s / WATCH_S) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - (v / (rows * step)) * (CHART.base - CHART.top);
  // Every fourth step draws the curve as well, and the phases' ends are among them.
  const points = path.filter((_, k) => k % 4 === 0);
  const line = (moments: readonly Moment[]) =>
    moments.map((m) => `${x(m.t_s).toFixed(1)},${y(m.speed_m_s).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.squidjet.view_speed")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: swim.jets }, (_, k) => (
        <rect
          key={k}
          x={x(k * CYCLE_S)}
          y={CHART.top}
          width={x(SQUEEZE_S) - x(0)}
          height={CHART.base - CHART.top}
          fill={hue(WATER_HUE)}
          fillOpacity={0.25}
        />
      ))}
      <Axes
        up={Array.from({ length: rows + 1 }, (_, i) => i * step)}
        along={[0, 1, 2, 3]}
        x={x}
        y={y}
        digits={step < 0.1 ? 2 : step < 1 ? 1 : 0}
        upName={t("experiments.squidjet.speed.axis")}
        alongName={t("experiments.squidjet.speed.time")}
      />
      <polyline points={line(points)} fill="none" stroke="currentColor" strokeWidth={1.4} strokeOpacity={0.6} />
      <polyline
        points={line([...points.filter((m) => m.t_s < now.t_s), now])}
        fill="none"
        stroke={hue(SPEED_HUE)}
        strokeWidth={2.6}
      />
      <circle cx={x(now.t_s)} cy={y(now.speed_m_s)} r={4.5} fill={hue(SPEED_HUE)} />
    </svg>
  );
}

/** The trick's axes: the water, per cent of the body's mass, and the highest speed drawn, m/s. */
const WATERS = { from: 20, to: 100, step: 5 };
const FASTEST = 4;

/** One squeeze with as much work in the jet, but `water` thrown: `½·w·u²` stays. */
function sameWork(swim: Swim, water: number): Swim {
  return { water, jet_m_s: swim.jet_m_s * Math.sqrt(swim.water / water), drag: swim.drag, jets: 1 };
}

/** One squeeze of always the same work, for more and more water thrown ever more slowly: the speed it gives. The dot: the page's squid. */
export function TrickView({ swim }: { swim: Swim }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (share: number) =>
    CHART.left + ((share - WATERS.from) / (WATERS.to - WATERS.from)) * (CHART.right - 12 - CHART.left);
  const y = (v: number) => CHART.base - (v / FASTEST) * (CHART.base - CHART.top);
  const points = useMemo(() => {
    const shares = Array.from(
      { length: (WATERS.to - WATERS.from) / WATERS.step + 1 },
      (_, i) => WATERS.from + i * WATERS.step,
    );
    return shares.map((share) => ({ share, top: figures(sameWork(swim, share / 100)).top_m_s }));
  }, [swim]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.squidjet.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        up={[0, 1, 2, 3, 4]}
        along={[20, 40, 60, 80, 100]}
        x={x}
        y={y}
        digits={0}
        upName={t("experiments.squidjet.trick.axis")}
        alongName={t("experiments.squidjet.trick.water")}
      />
      <polyline
        points={points.map((p) => `${x(p.share).toFixed(1)},${y(p.top).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(SPEED_HUE)}
        strokeWidth={2.4}
      />
      <circle
        cx={x(100 * swim.water)}
        cy={y(figures(sameWork(swim, swim.water)).top_m_s)}
        r={5}
        fill={hue(SPEED_HUE)}
      />
      <text x={x(26)} y={y(1.25)} fontSize={11} className="fill-current">
        {t("experiments.squidjet.trick.little")}
      </text>
      <text x={CHART.right} y={y(3.5)} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.squidjet.trick.much")}
      </text>
    </svg>
  );
}
