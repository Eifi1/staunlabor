/**
 * The drawings of the leaning coin's page: `SceneView`, `LeanChart`, `BendChart`.
 *
 * Apart from `leaningcoin-page.tsx` (the size limits): the page holds the state and the play, `leaningcoin-sections.tsx` the text
 * below it. Every number drawn is the port's (`simulate/leaningcoin.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FLAT_DEG, RUN_S, circle, figures, type Moment, type Setup } from "./simulate/leaningcoin";
import { STAGE, VIEW_FRAME } from "./stage";

const COIN_HUE = 0;
const TRACE_HUE = 1;
/** The scene: on the left the coin from behind, 110 units across; on the right the table from above, in its box. */
const SCENE = { width: 400, height: 270, foot: { x: 34, y: 222 }, across: 110, thick: 8 };
const TABLE = { left: 186, right: 376, top: 38, bottom: 222 };
/** The coin from above is never drawn smaller than this, half across. */
const LEAST_COIN = 9;
/** The scale bar's lengths, cm: the longest that fits. */
const BARS_CM = [500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5] as const;
const RADIAN = Math.PI / 180;

/** Where the table's points are drawn: straight ahead is up, the side the coin leans to is right; the whole run fits. */
function tableOf(run: readonly Moment[], setup: Setup) {
  const margin = setup.diameter_mm / 1000;
  const across = run.map((m) => m.y_m);
  const ahead = run.map((m) => m.x_m);
  const [left, right] = [Math.min(...across) - margin, Math.max(...across) + margin];
  const [low, high] = [Math.min(...ahead) - margin, Math.max(...ahead) + margin];
  const scale = Math.min((TABLE.right - TABLE.left) / (right - left), (TABLE.bottom - TABLE.top) / (high - low));
  const [midX, midY] = [(TABLE.left + TABLE.right) / 2, (TABLE.top + TABLE.bottom) / 2];
  return {
    scale,
    at: (m: Moment) =>
      [midX + (m.y_m - (left + right) / 2) * scale, midY - (m.x_m - (low + high) / 2) * scale] as const,
  };
}

/** The coin from behind, on its edge, tilted to the right by `lean` degrees; the dashed line is upright. */
function FromBehind({ lean, colour }: { lean: number; colour: string }) {
  const { foot, across, thick } = SCENE;
  return (
    <g>
      <line x1={10} y1={foot.y} x2={164} y2={foot.y} stroke="currentColor" strokeWidth={2} />
      <line
        x1={foot.x}
        y1={foot.y}
        x2={foot.x}
        y2={foot.y - across - 12}
        stroke="currentColor"
        strokeDasharray="4 4"
        strokeOpacity={0.6}
      />
      <rect
        x={foot.x - thick / 2}
        y={foot.y - across}
        width={thick}
        height={across}
        rx={2}
        fill={colour}
        transform={`rotate(${lean} ${foot.x} ${foot.y})`}
      />
    </g>
  );
}

/**
 * The coin seen from behind and, beside it, the table from above with the trace of the point the coin stands on, as far as it has got.
 * The table's frame is the whole run's from the start, so that nothing shifts while the coin rolls.
 */
export function SceneView({ setup, run, now }: { setup: Setup; run: readonly Moment[]; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.leaningcoin.scene.${key}`);
  const table = tableOf(run, setup);
  const [x, y] = table.at(now);
  const points = run.filter((m) => m.t_s < now.t_s).map((m) => table.at(m));
  const trace = [...points, [x, y]].map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
  const half = Math.max(LEAST_COIN, (setup.diameter_mm / 2000) * table.scale);
  const wide = half * Math.sin(now.lean_deg * RADIAN);
  const bar = BARS_CM.find((cm) => (cm / 100) * table.scale <= 90) ?? BARS_CM[BARS_CM.length - 1];
  const long = (bar / 100) * table.scale;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.leaningcoin.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={20} fontSize={12} className="fill-current">
        {s("behind")}
      </text>
      <text x={10} y={48} fontSize={20} fontWeight={600} className="fill-current">
        {`${formatNumber(now.lean_deg, 1, locale)}°`}
      </text>
      <FromBehind lean={now.lean_deg} colour={hue(COIN_HUE)} />
      <line x1={172} y1={10} x2={172} y2={260} stroke="currentColor" strokeOpacity={0.3} />
      <text x={182} y={20} fontSize={12} className="fill-current">
        {s("above")}
      </text>
      <polyline points={trace} fill="none" stroke={hue(TRACE_HUE)} strokeWidth={2} strokeLinejoin="round" />
      <g transform={`translate(${x} ${y}) rotate(${now.heading_rad / RADIAN})`}>
        <ellipse
          cx={wide}
          cy={0}
          rx={Math.max(1.5, wide)}
          ry={half}
          fill={hue(COIN_HUE)}
          fillOpacity={0.6}
          stroke={hue(COIN_HUE)}
          strokeWidth={1.5}
        />
      </g>
      <line x1={182} y1={244} x2={182 + long} y2={244} stroke="currentColor" strokeWidth={2} />
      <line x1={182} y1={240} x2={182} y2={248} stroke="currentColor" strokeWidth={2} />
      <line x1={182 + long} y1={240} x2={182 + long} y2={248} stroke="currentColor" strokeWidth={2} />
      <text x={182 + long + 8} y={248} fontSize={12} className="fill-current">
        {`${formatNumber(bar, bar < 1 ? 1 : 0, locale)} cm`}
      </text>
    </svg>
  );
}

/** Both charts' frame. */
const CHART = { width: 400, height: 230, left: 40, right: 384, top: 34, base: 180 };

/** The charts' axes with their ticks and names. */
function Axes({
  x,
  y,
  xs,
  ys,
  xDigits,
  names,
}: {
  x: (v: number) => number;
  y: (v: number) => number;
  xs: readonly number[];
  ys: readonly number[];
  xDigits: number;
  names: { x: string; y: string };
}) {
  const locale = useLocale();
  return (
    <g>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {xs.map((v) => (
        <text key={v} x={x(v)} y={CHART.base + 16} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(v, xDigits, locale)}
        </text>
      ))}
      {ys.map((v) => (
        <text key={v} x={CHART.left - 6} y={y(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={8} y={16} fontSize={12} className="fill-current">
        {names.y}
      </text>
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 12}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {names.x}
      </text>
    </g>
  );
}

const lineOf = (points: readonly (readonly [number, number])[]) =>
  points.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ");

/** The lean over the time: the rolling coin's as far as it has got, and the whole fall of one that cannot turn. */
export function LeanChart({ run, rail, now }: { run: readonly Moment[]; rail: readonly Moment[]; now: Moment }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.leaningcoin.lean.${key}`);
  const x = (time: number) => CHART.left + (time / RUN_S) * (CHART.right - CHART.left);
  const y = (lean: number) => CHART.base - (lean / FLAT_DEG) * (CHART.base - CHART.top);
  const at = (m: Moment) => [x(m.t_s), y(m.lean_deg)] as const;
  const [nowX, nowY] = at(now);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.leaningcoin.view_lean")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        x={x}
        y={y}
        xs={[0, 1, 2, 3, 4, 5, 6]}
        ys={[0, 20, 40, 60, 80]}
        xDigits={0}
        names={{ x: c("time"), y: c("lean") }}
      />
      <polyline points={lineOf(rail.map(at))} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="5 3" />
      <text x={x(rail[rail.length - 1].t_s) + 8} y={CHART.top + 4} fontSize={12} className="fill-current">
        {c("rail")}
      </text>
      <polyline
        points={lineOf([...run.filter((m) => m.t_s < now.t_s).map(at), [nowX, nowY]])}
        fill="none"
        stroke={hue(COIN_HUE)}
        strokeWidth={2}
      />
      <circle cx={nowX} cy={nowY} r={4} fill={hue(COIN_HUE)} />
    </svg>
  );
}

/** The trick's chart: speeds up to 0.6 m/s, bends up to 70 cm, for three leans; the two bends the text names as dots. */
const BENDS = { fastest: 0.6, widest: 70, leans: [5, 10, 20], step: 0.01 } as const;
const NAMED = [
  // Its words above and to the right, clear of the upright line; the other's to the left, clear of the curve.
  { speed_m_s: 0.25, dx: -4, dy: -18, anchor: "start" },
  { speed_m_s: 0.5, dx: -8, dy: -8, anchor: "end" },
] as const;

/**
 * The steady bend's radius over the speed, for three leans: with the square of the speed, and the tighter the steeper. Dashed where the
 * steady circle would not hold; the upright line is the slowest speed at which a coin rolls on upright.
 */
export function BendChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.leaningcoin.bends.${key}`);
  const x = (speed: number) => CHART.left + (speed / BENDS.fastest) * (CHART.right - 34 - CHART.left);
  const y = (cm: number) => CHART.base - (cm / BENDS.widest) * (CHART.base - CHART.top);
  const speeds = Array.from({ length: 56 }, (_, k) => 0.05 + k * BENDS.step);
  const upright = figures(setup).upright_m_s;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.leaningcoin.view_bends")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        x={x}
        y={y}
        xs={[0, 0.2, 0.4, 0.6]}
        ys={[0, 20, 40, 60]}
        xDigits={1}
        names={{ x: c("speed"), y: c("radius") }}
      />
      <line
        x1={x(upright)}
        y1={CHART.top}
        x2={x(upright)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="2 3"
      />
      <text x={x(upright) - 5} y={CHART.top + 10} fontSize={12} textAnchor="end" className="fill-current">
        {`${formatNumber(upright, 2, locale)} m/s`}
      </text>
      {BENDS.leans.map((lean_deg, k) => {
        const bends = speeds.map((speed_m_s) => ({ speed_m_s, ...circle({ ...setup, speed_m_s, lean_deg }) }));
        const line = (holds: boolean) =>
          lineOf(bends.filter((b) => b.holds === holds).map((b) => [x(b.speed_m_s), y(100 * b.radius_m)] as const));
        const last = bends[bends.length - 1];
        return (
          <g key={lean_deg}>
            <polyline points={line(false)} fill="none" stroke={hue(k)} strokeWidth={2} strokeDasharray="3 3" />
            <polyline points={line(true)} fill="none" stroke={hue(k)} strokeWidth={2.5} />
            <text x={x(BENDS.fastest) + 6} y={y(100 * last.radius_m) + 4} fontSize={12} className="fill-current">
              {`${lean_deg}°`}
            </text>
          </g>
        );
      })}
      {NAMED.map(({ speed_m_s, dx, dy, anchor }) => {
        const cm = 100 * circle({ ...setup, speed_m_s, lean_deg: BENDS.leans[0] }).radius_m;
        return (
          <g key={speed_m_s}>
            <circle cx={x(speed_m_s)} cy={y(cm)} r={4} fill={hue(0)} />
            <text x={x(speed_m_s) + dx} y={y(cm) + dy} fontSize={12} textAnchor={anchor} className="fill-current">
              {`${formatNumber(cm, 0, locale)} cm`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
