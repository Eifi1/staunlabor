/**
 * The drawings of the page `lighthouse`: `LensView` (the lens cut open from the side, the flame at its focus and the light through
 * it), `FaceView` (what a ship sees: the shining lens and the bare flame to one scale) and `StepsChart` (the glass against the
 * number of steps). The page (`lighthouse-page.tsx`) holds the state and the play, `lighthouse-sections.tsx` the text below it.
 * Every ray, ring and weight drawn is the port's (`simulate/lighthouse.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, MAX_STEPS, ray, rings, type LensFigures, type Look, type Ring } from "./simulate/lighthouse";
import { STAGE, VIEW_FRAME } from "./stage";

/** Light, and the night behind it: the same by day and by night on the page. */
const LIGHT = "#f2a516";
const NIGHT = "rgb(12 14 24)";

const VIEW = { width: 360, height: 306 };
/** The flame, the axis, how far the flat face stands from the flame, and where the beam leaves the drawing. */
const FLAME_X = 26;
const AXIS_Y = 132;
const FOCUS = 136;
const FACE_X = FLAME_X + FOCUS;
const END_X = 352;
/** Rays drawn on each side of the axis, and the share of the opening the outermost of them stands at. */
const RAYS = 6;
const OUTERMOST = 0.97;
/** Points along one ring's face. */
const ARC = 8;

const at = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** Half of the glass (1 the upper) as a polygon's points: along the flat face, then ring by ring back to the axis. */
function halfGlass(look: Look, all: readonly Ring[], scale: number, side: 1 | -1): string {
  const points = [at(FACE_X, AXIS_Y)];
  points.push(at(FACE_X, AXIS_Y - side * scale * look.focal_mm * Math.tan(all[all.length - 1].to_rad)));
  for (const ring of [...all].reverse())
    for (let i = ARC; i >= 0; i -= 1) {
      const [depth, out] = ray(look, ring.axis_mm, ring.from_rad + ((ring.to_rad - ring.from_rad) * i) / ARC);
      points.push(at(FACE_X + scale * depth, AXIS_Y - side * scale * out));
    }
  return points.join(" ");
}

/** One ray: from the flame's middle to the flat face, through the glass, and out level. */
function lightRay(look: Look, all: readonly Ring[], scale: number, share: number): string {
  const u = Math.abs(share) * all[all.length - 1].to_rad;
  const side = share < 0 ? -1 : 1;
  const ring = all.find(({ to_rad }) => u <= to_rad) ?? all[all.length - 1];
  const [depth, out] = ray(look, ring.axis_mm, u);
  const exitY = AXIS_Y - side * scale * out;
  return [
    at(FLAME_X, AXIS_Y),
    at(FACE_X, AXIS_Y - side * FOCUS * Math.tan(u)),
    at(FACE_X + scale * depth, exitY),
    at(END_X, exitY),
  ].join(" ");
}

/** The flame as tall as it is wide in the model, but never too small to see. */
function Flame({ size }: { size: number }) {
  const half = Math.max(5, size / 2);
  const wide = Math.min(11, half * 0.7);
  return (
    <path
      d={`M${FLAME_X},${AXIS_Y - half} Q${FLAME_X + wide * 1.6},${AXIS_Y + half * 0.4} ${FLAME_X},${AXIS_Y + half} Q${FLAME_X - wide * 1.6},${AXIS_Y + half * 0.4} ${FLAME_X},${AXIS_Y - half} Z`}
      fill={LIGHT}
      stroke="currentColor"
      strokeWidth={0.8}
    />
  );
}

/** The two swatches under the drawing: the glass, and what was left out of the whole lens. */
function Legend({ cut }: { cut: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const rows = cut ? ["glass", "left_out"] : ["glass"];
  return (
    <g fontSize={12} className="fill-current">
      {rows.map((key, i) => (
        <g key={key}>
          <rect
            x={12}
            y={267 + 18 * i}
            width={20}
            height={11}
            fill={hue(0)}
            fillOpacity={key === "glass" ? 0.55 : 0.1}
            stroke="currentColor"
            strokeWidth={0.8}
            strokeDasharray={key === "glass" ? undefined : "4 3"}
          />
          <text x={40} y={277 + 18 * i}>
            {t(`experiments.lighthouse.scene.${key}`)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The lens from the side, cut open: the flame at its focus, the glass, the whole lens's outline and the light. */
export function LensView({ look }: { look: Look }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const scale = FOCUS / look.focal_mm;
  const { glass, whole, light } = useMemo(() => {
    const cut = rings(look);
    const solid = { ...look, steps: 1 };
    const one = rings(solid);
    const shares = Array.from({ length: 2 * RAYS + 1 }, (_, i) => ((i - RAYS) / RAYS) * OUTERMOST);
    return {
      glass: ([1, -1] as const).map((side) => halfGlass(look, cut, scale, side)),
      whole: ([1, -1] as const).map((side) => halfGlass(solid, one, scale, side)),
      light: shares.map((share) => lightRay(look, cut, scale, share)),
    };
  }, [look, scale]);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.lighthouse.view_lens")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {look.steps > 1 &&
        whole.map((points, i) => (
          <polygon
            key={i}
            points={points}
            fill={hue(0)}
            fillOpacity={0.1}
            stroke="currentColor"
            strokeOpacity={0.7}
            strokeWidth={0.8}
            strokeDasharray="4 3"
          />
        ))}
      {light.map((points, i) => (
        <polyline key={i} points={points} fill="none" stroke={LIGHT} strokeWidth={1.8} strokeLinejoin="round" />
      ))}
      {glass.map((points, i) => (
        <polygon
          key={i}
          points={points}
          fill={hue(0)}
          fillOpacity={0.55}
          stroke="currentColor"
          strokeWidth={0.8}
          strokeLinejoin="round"
        />
      ))}
      <Flame size={scale * look.flame_mm} />
      <Legend cut={look.steps > 1} />
    </svg>
  );
}

const FACE = { width: 360, height: 216, y: 96, radius: 84, lensX: 94, flameX: 266 };

/** What a ship sees: the lens's shining rings with the dark rises between them, and the bare flame to the same scale. */
export function FaceView({ look, shown }: { look: Look; shown: LensFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const all = useMemo(() => rings(look), [look]);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.lighthouse.scene.${key}`, values);
  const scale = (2 * FACE.radius) / Math.max(shown.width_mm, look.flame_mm);
  const shine = 1 - shown.lost_percent / 100;
  return (
    <svg
      viewBox={`0 0 ${FACE.width} ${FACE.height}`}
      role="img"
      aria-label={t("experiments.lighthouse.view_face")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={4} y={4} width={FACE.width - 8} height={184} rx={6} fill={NIGHT} />
      {all.slice(1).map(({ from_mm, to_mm }) => (
        <circle
          key={to_mm}
          cx={FACE.lensX}
          cy={FACE.y}
          r={(scale * (from_mm + to_mm)) / 2}
          fill="none"
          stroke={LIGHT}
          strokeOpacity={shine}
          strokeWidth={scale * (to_mm - from_mm)}
        />
      ))}
      <circle cx={FACE.lensX} cy={FACE.y} r={scale * all[0].to_mm} fill={LIGHT} fillOpacity={shine} />
      <circle cx={FACE.flameX} cy={FACE.y} r={(scale * look.flame_mm) / 2} fill={LIGHT} />
      <g fontSize={12} className="fill-current" textAnchor="middle">
        <text x={FACE.lensX} y={204}>
          {s("lens", { cm: formatNumber(shown.width_mm / 10, 0, locale) })}
        </text>
        <text x={FACE.flameX} y={204}>
          {s("flame", { cm: formatNumber(look.flame_mm / 10, 1, locale) })}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 230, left: 44, right: 350, top: 30, base: 186 };
const MARKED = [1, 10, 20, 30, 40];

/** Round steps for the chart's own axis: 1, 2 or 5 times a power of ten, three to six of them up to `top`. */
function gridKg(top: number): number[] {
  const power = 10 ** Math.floor(Math.log10(top / 3));
  const step = [1, 2, 5, 10].map((times) => times * power).find((size) => top / size <= 6) ?? 10 * power;
  return Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step);
}

/** The glass's weight against the number of steps, for one lens. */
export function StepsChart({ look }: { look: Look }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const weights = useMemo(
    () => Array.from({ length: MAX_STEPS }, (_, i) => ({ steps: i + 1, kg: figures({ ...look, steps: i + 1 }).kg })),
    [look],
  );
  const top = weights[0].kg * 1.05;
  const x = (steps: number) => CHART.left + 8 + ((steps - 1) / (MAX_STEPS - 1)) * (CHART.right - CHART.left - 16);
  const y = (kg: number) => CHART.base - (kg / top) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lighthouse.view_steps")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {gridKg(top).map((kg) => (
        <g key={kg}>
          <line
            x1={CHART.left}
            y1={y(kg)}
            x2={CHART.right}
            y2={y(kg)}
            stroke="currentColor"
            strokeOpacity={kg === 0 ? 0.9 : 0.2}
          />
          <text x={CHART.left - 6} y={y(kg) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(kg, 0, locale)}
          </text>
        </g>
      ))}
      {weights.map(({ steps, kg }) => (
        <circle key={steps} cx={x(steps)} cy={y(kg)} r={steps === look.steps ? 5 : 3} fill={hue(0)} />
      ))}
      <g fontSize={12} className="fill-current">
        <text x={8} y={18}>
          {t("experiments.lighthouse.chart.weight")}
        </text>
        {MARKED.map((steps) => (
          <text key={steps} x={x(steps)} y={CHART.base + 17} textAnchor="middle">
            {steps}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 36} textAnchor="middle">
          {t("experiments.lighthouse.chart.steps")}
        </text>
      </g>
    </svg>
  );
}
