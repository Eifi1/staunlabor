/**
 * The drawings of the wheel turned by heat: `SceneView` (the wheel from the
 * side, its rim coloured by its temperature turning steadily, the magnet and the
 * flame or the water, the pull on the rim; beside it the rim's magnetisation in
 * the magnet's field over its temperature) and `TrickView` (the magnet's torque
 * over the speed against the drag, for the page's two wheels).
 *
 * Apart from `curie-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `curie-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/curie.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DRAG_N_M_S,
  FIELD_WIDTH_M,
  HEATER_M,
  KELVIN,
  MATERIALS,
  RADIUS_M,
  fieldT,
  loop,
  magnetisationAM,
  profileC,
  steadyOmega,
  torqueNM,
  type CurieFigures,
  type Wheel,
} from "./simulate/curie";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the wheel on the left, the chart's frame on the right. */
const SCENE = { width: 420, height: 266, cx: 112, cy: 112, r: 86, left: 262, right: 404, top: 26, foot: 212 };
/** The rim drawn as this many arcs, each its own temperature's colour. */
const ARCS = 96;
/** Pixels of rim per metre of the real ring. */
const SCALE = SCENE.r / RADIUS_M;
const MAGNET_HUE = 0;
const PULL_HUE = 1;
const COLD = [59, 130, 246];
const HOT = [239, 68, 68];

/** Where a point `s` along the rim from the magnet's centre is drawn: the magnet at the bottom, `s` running right. */
function onRim(s: number, inset = 0): [number, number] {
  const phi = Math.PI / 2 - s / RADIUS_M;
  const r = SCENE.r - inset;
  return [SCENE.cx + r * Math.cos(phi), SCENE.cy + r * Math.sin(phi)];
}

/** Blue at `low` to red at `high`: the rim's coolest to its warmest. */
function tint(temp: number, low: number, high: number): string {
  const k = high > low ? Math.min(1, Math.max(0, (temp - low) / (high - low))) : 0;
  const c = COLD.map((v, i) => Math.round(v + (HOT[i] - v) * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/**
 * The rim's arcs, each coloured by the steady temperature there, from its
 * coolest to its warmest: turning, the rim is warmed through and its swing is a
 * fraction of a degree, which a scale from the room to the heater would hide.
 */
function RimView({ wheel, omega }: { wheel: Wheel; omega: number }) {
  const state = loop(wheel, omega);
  const step = (2 * Math.PI * RADIUS_M) / ARCS;
  const temps = Array.from({ length: ARCS }, (_, i) => profileC(wheel, state, (i - ARCS / 2 + 0.5) * step));
  const low = Math.min(...temps);
  const high = Math.max(...temps);
  return (
    <g strokeWidth={7} fill="none">
      {temps.map((temp, i) => {
        const s = (i - ARCS / 2) * step;
        const [x1, y1] = onRim(s);
        const [x2, y2] = onRim(s + step * 1.05);
        return (
          <path
            key={i}
            d={`M${x1.toFixed(1)},${y1.toFixed(1)} A${SCENE.r},${SCENE.r} 0 0 0 ${x2.toFixed(1)},${y2.toFixed(1)}`}
            stroke={tint(temp, low, high)}
          />
        );
      })}
    </g>
  );
}

/** The pull on the rim near the magnet: arrows along it, as long as `M·dB/ds` there. */
function PullView({ wheel, omega }: { wheel: Wheel; omega: number }) {
  const hue = useChartHue();
  const state = loop(wheel, omega);
  const material = MATERIALS[wheel.material];
  const places = [-2.4, -1.6, -0.8, 0.8, 1.6, 2.4].map((k) => k * FIELD_WIDTH_M);
  const pulls = places.map((s) => {
    const gradient = (-s / FIELD_WIDTH_M ** 2) * fieldT(wheel, s);
    return magnetisationAM(material, profileC(wheel, state, s), fieldT(wheel, s)) * gradient;
  });
  const most = Math.max(...pulls.map(Math.abs), 1e-300);
  return (
    <g stroke={hue(PULL_HUE)} fill={hue(PULL_HUE)} strokeWidth={2}>
      {places.map((s, i) => {
        const length = (22 * pulls[i]) / most;
        if (Math.abs(length) < 1.5) return null;
        const [x1, y1] = onRim(s, 14);
        const [x2, y2] = onRim(s + length / SCALE, 14);
        return <line key={s} x1={x1} y1={y1} x2={x2} y2={y2} markerEnd="url(#curie-pull)" />;
      })}
    </g>
  );
}

/** The magnet under the rim's foot and the heater on its far side: a flame, or a trough of water. */
function MagnetAndHeater({ wheel }: { wheel: Wheel }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { cx, cy, r } = SCENE;
  const half = FIELD_WIDTH_M * SCALE;
  const reach = HEATER_M * SCALE;
  const foot = cy + r;
  const flame = wheel.material === "nickel";
  return (
    <g>
      <rect x={cx - half} y={foot + 8} width={half} height={20} fill={hue(MAGNET_HUE)} fillOpacity={0.85} />
      <rect x={cx} y={foot + 8} width={half} height={20} fill="#64748b" />
      <text x={cx - half - 4} y={foot + 22} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.curie.scene.magnet")}
      </text>
      {flame ? (
        <path
          d={`M${cx + 4},${foot + 34} C${cx + 2},${foot + 14} ${cx + reach * 0.4},${foot + 10} ${cx + reach * 0.55},${foot - 6} C${cx + reach * 0.7},${foot + 10} ${cx + reach},${foot + 14} ${cx + reach - 4},${foot + 34} Z`}
          fill="#f97316"
          fillOpacity={0.8}
        />
      ) : (
        <rect x={cx} y={foot - 6} width={reach} height={16} rx={3} fill="#38bdf8" fillOpacity={0.45} />
      )}
      <text x={cx + reach + 6} y={foot + 30} fontSize={10} className="fill-current">
        {t(flame ? "experiments.curie.scene.flame" : "experiments.curie.scene.water")}
      </text>
    </g>
  );
}

/** The wheel: its spokes turned by `angle`, the rim, the pull, the magnet and the heater, the speed. */
function WheelView({ wheel, shown, angle }: { wheel: Wheel; shown: CurieFigures; angle: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, cy, r } = SCENE;
  return (
    <g>
      <defs>
        <marker id="curie-pull" viewBox="0 0 8 8" refX={6} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(PULL_HUE)} />
        </marker>
      </defs>
      {Array.from({ length: 6 }, (_, k) => {
        const phi = Math.PI / 2 - angle + (k * Math.PI) / 3;
        return (
          <line
            key={k}
            x1={cx}
            y1={cy}
            x2={cx + (r - 4) * Math.cos(phi)}
            y2={cy + (r - 4) * Math.sin(phi)}
            stroke="currentColor"
            strokeOpacity={0.45}
            strokeWidth={1.5}
          />
        );
      })}
      <circle cx={cx} cy={cy} r={5} className="fill-current" />
      <RimView wheel={wheel} omega={shown.omega} />
      <PullView wheel={wheel} omega={shown.omega} />
      <MagnetAndHeater wheel={wheel} />
      <text x={cx} y={14} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.curie.scene.speed", { n: formatNumber((shown.omega * 60) / (2 * Math.PI), 1, locale) })}
      </text>
    </g>
  );
}

/** The chart's temperatures, °C, for each metal. */
const SPANS = { nickel: [0, 900], gadolinium: [-20, 90] } as const;

/** The rim's magnetisation in the magnet's full field over its temperature, the Curie point, the rim's two temperatures. */
function MagnetisationChart({ wheel, shown }: { wheel: Wheel; shown: CurieFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const material = MATERIALS[wheel.material];
  const [low, high] = SPANS[wheel.material];
  const n = 60;
  const temps = Array.from({ length: n + 1 }, (_, i) => low + ((high - low) * i) / n);
  const values = temps.map((c) => magnetisationAM(material, c, wheel.field_t) / 1000);
  const top = Math.max(...values) * 1.15;
  const xOf = (c: number) => SCENE.left + ((c - low) / (high - low)) * (SCENE.right - SCENE.left);
  const yOf = (m: number) => SCENE.foot - (m / top) * (SCENE.foot - SCENE.top);
  const curve = temps.map((c, i) => `${xOf(c).toFixed(1)},${yOf(values[i]).toFixed(1)}`).join(" ");
  const curie = material.curie_k - KELVIN;
  const dot = (c: number) => ({ x: xOf(c), y: yOf(magnetisationAM(material, c, wheel.field_t) / 1000) });
  const marks = [
    { c: shown.enters_c, key: "in", fill: "#3b82f6" },
    { c: shown.leaves_c, key: "out", fill: "#ef4444" },
  ];
  return (
    <g>
      <line x1={SCENE.left} y1={SCENE.foot} x2={SCENE.right} y2={SCENE.foot} stroke="currentColor" />
      <line x1={SCENE.left} y1={SCENE.top} x2={SCENE.left} y2={SCENE.foot} stroke="currentColor" />
      <line
        x1={xOf(curie)}
        y1={SCENE.top}
        x2={xOf(curie)}
        y2={SCENE.foot}
        stroke="currentColor"
        strokeDasharray="3 3"
        strokeOpacity={0.5}
      />
      <text x={xOf(curie) + 3} y={SCENE.top + 8} fontSize={9} className="fill-current">
        {t("experiments.curie.chart.curie")}
      </text>
      <polyline points={curve} fill="none" stroke={hue(MAGNET_HUE)} strokeWidth={2} />
      {[low, high].map((c) => (
        <text key={c} x={xOf(c)} y={SCENE.foot + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(c, 0, locale)}
        </text>
      ))}
      <text x={SCENE.right} y={SCENE.foot + 24} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.curie.chart.axis_t")}
      </text>
      <text x={SCENE.left} y={SCENE.top - 10} fontSize={9} className="fill-current">
        {t("experiments.curie.chart.axis_m")}
      </text>
      {marks.map(({ c, key, fill }, k) => {
        const p = dot(c);
        return (
          <g key={key}>
            <circle cx={p.x} cy={p.y} r={key === "in" ? 4.5 : 3} fill={fill} />
            <text x={SCENE.left} y={SCENE.foot + 36 + 11 * k} fontSize={9} fill={fill}>
              {t(`experiments.curie.chart.mark_${key}`)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/**
 * The wheel from the side, turning steadily: its spokes turned by `angle`, its
 * rim coloured blue at the room's temperature to red at the heater's (the
 * colours stand still while the rim runs through them), arrows of the magnet's
 * pull near it, the magnet and the flame or the water; beside it the rim's
 * magnetisation in the magnet's field over its temperature, the Curie point
 * dashed, the rim where it comes back to the magnet and where it leaves the heater.
 */
export function SceneView({ wheel, shown, angle }: { wheel: Wheel; shown: CurieFigures; angle: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.curie.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <WheelView wheel={wheel} shown={shown} angle={angle} />
      <MagnetisationChart wheel={wheel} shown={shown} />
    </svg>
  );
}

/** The trick's frame in its own units; its speeds, rad/s, and torques, μN·m, on log scales. */
const CHART = { width: 340, height: 230, left: 46, right: 324, top: 14, base: 192 };
const SPEEDS = [0.01, 300] as const;
const TORQUES = [0.1, 1e4] as const;
const CURVE_POINTS = 36;

function logScale([lo, hi]: readonly [number, number], from: number, to: number) {
  return (v: number) => from + ((Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo))) * (to - from);
}

/** A wheel's torque over the speed, μN·m, and its steady speed. */
function torqueCurve(wheel: Wheel) {
  const speeds = Array.from(
    { length: CURVE_POINTS + 1 },
    (_, i) => SPEEDS[0] * (SPEEDS[1] / SPEEDS[0]) ** (i / CURVE_POINTS),
  );
  return { points: speeds.map((w) => [w, torqueNM(wheel, w) * 1e6] as const), steady: steadyOmega(wheel) };
}

/**
 * The trick: the magnet's torque on the turning wheel over its speed, for the
 * page's gadolinium ring in water at 40 °C and its nickel ring in a flame of
 * 700 °C, against the drag, a straight line; each wheel turns where its curve
 * meets the line. Both scales logarithmic.
 */
export function TrickView({ wheels }: { wheels: readonly Wheel[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(() => wheels.map(torqueCurve), [wheels]);
  const xOf = logScale(SPEEDS, CHART.left, CHART.right);
  const yOf = logScale(TORQUES, CHART.base, CHART.top);
  const clampY = (v: number) => yOf(Math.min(TORQUES[1], Math.max(TORQUES[0], v)));
  const drag = SPEEDS.map((w) => `${xOf(w).toFixed(1)},${clampY(DRAG_N_M_S * w * 1e6).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.curie.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0.01, 0.1, 1, 10, 100].map((w) => (
        <text key={w} x={xOf(w)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(w, w < 1 ? 2 : 0, locale)}
        </text>
      ))}
      {[0.1, 10, 1000].map((v) => (
        <text key={v} x={CHART.left - 4} y={yOf(v) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(v, v < 1 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.curie.trick.axis_w")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.curie.trick.axis_tau")}
      </text>
      <polyline points={drag} fill="none" stroke="currentColor" strokeDasharray="5 4" strokeWidth={1.5} />
      {curves.map((curve, k) => {
        const points = curve.points
          .filter(([, v]) => v > TORQUES[0])
          .map(([w, v]) => `${xOf(w).toFixed(1)},${clampY(v).toFixed(1)}`)
          .join(" ");
        const at = curve.steady;
        return (
          <g key={wheels[k].material}>
            <polyline points={points} fill="none" stroke={hue(k)} strokeWidth={2} />
            {at > SPEEDS[0] && <circle cx={xOf(at)} cy={clampY(DRAG_N_M_S * at * 1e6)} r={4} fill={hue(k)} />}
            {/* The labels in the empty middle above: the curves fall from the top left, the drag rises from the foot. */}
            <text x={xOf(0.4)} y={CHART.top + 12 + 12 * k} fontSize={9} fill={hue(k)}>
              {t(`experiments.curie.trick.${wheels[k].material}`, {
                n: formatNumber((at * 60) / (2 * Math.PI), 1, locale),
              })}
            </text>
          </g>
        );
      })}
      <text
        x={CHART.right - 4}
        y={clampY(DRAG_N_M_S * 200 * 1e6) + 14}
        fontSize={9}
        textAnchor="end"
        className="fill-current"
      >
        {t("experiments.curie.trick.drag")}
      </text>
    </svg>
  );
}
