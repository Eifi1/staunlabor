/**
 * The drawings of the page of the Sun that has already set: `SceneView`, `LiftChart`, `RayView`.
 *
 * Apart from `sunsetlate-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `sunsetlate-sections.tsx` the text below it. Every number drawn is the port's (`simulate/sunsetlate.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { css, lamp } from "./simulate/colour";
import { HALF_SUN_MIN } from "./simulate/sextant";
import { hue, SUN_K, sunLight } from "./simulate/sky";
import { figures, liftArcmin, seenArcmin, type Setup } from "./simulate/sunsetlate";
import { STAGE, VIEW_FRAME } from "./stage";

/** The dusk, the sea and the words on them, the same by day and by night; the Sun in the colour its light has at the horizon. */
const DUSK = "#2a2233";
const SEA = "#12212c";
const PALE = "#ece7dc";
/** A ground three views wide: on a low window the view is narrower than its frame, and the sky must still fill it. */
const wide = (width: number) => ({ x: -width, width: 3 * width });
const SUN = css(hue(lamp(SUN_K), sunLight(0)));

/** The scene: 1.8 units a minute of arc, the horizon at `sea`. */
const SCENE = { width: 330, height: 276, sea: 134, middle: 105, perArcmin: 1.8 } as const;
const up = (arcmin: number) => SCENE.sea - arcmin * SCENE.perArcmin;
/** Rows of the Sun's outline from its lower edge to its upper one, closer at the ends, where it is round. */
const ROWS = 48;

/** The outline of the Sun as seen, its middle truly `height` high: at every height as wide as the Sun is where that light comes
 *  from; cut off by the horizon, and nothing once it is gone. */
function outline(height: number, airC: number): string {
  const top = seenArcmin(height + HALF_SUN_MIN, airC);
  if (top <= 0) return "";
  const bottom = Math.max(0, seenArcmin(height - HALF_SUN_MIN, airC));
  const rows = Array.from({ length: ROWS + 1 }, (_, k) => {
    const seen = bottom + ((top - bottom) * (1 - Math.cos((Math.PI * k) / ROWS))) / 2;
    const off = seen - liftArcmin(seen, airC) - height;
    return [Math.sqrt(Math.max(0, HALF_SUN_MIN ** 2 - off ** 2)), seen];
  });
  const at = ([half, seen]: number[], side: number) =>
    `${(SCENE.middle + side * half * SCENE.perArcmin).toFixed(1)},${up(seen).toFixed(1)}`;
  return `M${rows.map((row) => at(row, 1)).join("L")}L${[...rows]
    .reverse()
    .map((row) => at(row, -1))
    .join("L")}Z`;
}

/** The Sun beyond the frame, as at midnight far north: an arrow says which way and how high, or the picture would be empty. */
function Away({ height }: { height: number }) {
  const locale = useLocale();
  const above = up(height) + HALF_SUN_MIN * SCENE.perArcmin < 0;
  if (!above && up(height) - HALF_SUN_MIN * SCENE.perArcmin <= SCENE.height) return null;
  const [tip, back] = above ? [10, 1] : [SCENE.height - 10, -1];
  return (
    <g>
      <path
        d={`M${SCENE.middle},${tip + 28 * back} V${tip} m-6,${8 * back} l6,${-8 * back} l6,${8 * back}`}
        fill="none"
        stroke={PALE}
        strokeWidth={2}
      />
      <text x={SCENE.middle + 14} y={tip + 14 * back + 4} fontSize={12.5} fill={PALE}>
        {`${formatNumber(height / 60, 1, locale)}°`}
      </text>
    </g>
  );
}

/** The Sun as the air shows it, over the sea, and dashed where it truly stands; a degree's marks at the left. */
export function SceneView({ setup, height }: { setup: Setup; height: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const seen = outline(height, setup.air_c);
  const label = SCENE.middle + HALF_SUN_MIN * SCENE.perArcmin + 12;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.sunsetlate.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect {...wide(SCENE.width)} height={SCENE.height} fill={DUSK} />
      <rect {...wide(SCENE.width)} y={SCENE.sea} height={SCENE.height - SCENE.sea} fill={SEA} />
      {seen !== "" && <path d={seen} fill={SUN} />}
      <circle
        cx={SCENE.middle}
        cy={up(height)}
        r={HALF_SUN_MIN * SCENE.perArcmin}
        fill="none"
        stroke={PALE}
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      {seen !== "" && (
        <text x={label} y={up(Math.max(4, seenArcmin(height, setup.air_c))) + 4} fontSize={12.5} fill={PALE}>
          {t("experiments.sunsetlate.scene.seen")}
        </text>
      )}
      <text x={label} y={up(height) + 4} fontSize={12.5} fill={PALE}>
        {t("experiments.sunsetlate.scene.truly")}
      </text>
      <Away height={height} />
      {[1, 0, -1].map((degree) => (
        <g key={degree}>
          <line x1={0} y1={up(60 * degree)} x2={8} y2={up(60 * degree)} stroke={PALE} strokeWidth={1.5} />
          <text x={12} y={up(60 * degree) + 4} fontSize={11.5} fill={PALE}>
            {`${formatNumber(degree, 0, locale)}°`}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The chart of the lift: heights as seen from 0° to 4°, lifts from 0′ to 40′. */
const CHART = { width: 330, height: 226, left: 40, right: 316, top: 28, bottom: 182, degrees: 4, most: 40 } as const;
const BENNETT_C = 10;
const chartX = (degree: number) => CHART.left + (degree / CHART.degrees) * (CHART.right - CHART.left);
const chartY = (lift: number) => CHART.bottom - (lift / CHART.most) * (CHART.bottom - CHART.top);
const CURVE = Array.from({ length: 81 }, (_, k) => (k * CHART.degrees) / 80)
  .map((degree) => `${chartX(degree).toFixed(1)},${chartY(liftArcmin(60 * degree, BENNETT_C)).toFixed(1)}`)
  .join(" ");

/** How much the air lifts at each height, and the Sun's two edges on that curve as it touches the sea. */
export function LiftChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const tall = figures({ latitude_deg: 0, season: "equinox", air_c: BENNETT_C }).tall_arcmin;
  const edges = [
    { key: "lower", seen: 0, raise: 1 },
    // Its words stand clear above the line of 30′.
    { key: "upper", seen: tall, raise: 8 },
  ].map((edge) => ({ ...edge, lift: liftArcmin(edge.seen, BENNETT_C) }));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.sunsetlate.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={16} fontSize={11.5} className="fill-current">
        {t("experiments.sunsetlate.chart.lift")}
      </text>
      {[0, 10, 20, 30, 40].map((lift) => (
        <g key={lift}>
          <line
            x1={CHART.left}
            y1={chartY(lift)}
            x2={CHART.right}
            y2={chartY(lift)}
            stroke="currentColor"
            opacity={0.25}
          />
          <text x={CHART.left - 6} y={chartY(lift) + 4} fontSize={11.5} textAnchor="end" className="fill-current">
            {`${formatNumber(lift, 0, locale)}′`}
          </text>
        </g>
      ))}
      {[0, 1, 2, 3, 4].map((degree) => (
        <text
          key={degree}
          x={chartX(degree)}
          y={CHART.bottom + 17}
          fontSize={11.5}
          textAnchor="middle"
          className="fill-current"
        >
          {`${formatNumber(degree, 0, locale)}°`}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 8} fontSize={11.5} textAnchor="end" className="fill-current">
        {t("experiments.sunsetlate.chart.height")}
      </text>
      <polyline points={CURVE} fill="none" stroke="var(--text-primary)" strokeWidth={2.5} />
      {edges.map(({ key, seen, lift, raise }) => (
        <g key={key}>
          <circle cx={chartX(seen / 60)} cy={chartY(lift)} r={4.5} fill="var(--text-primary)" />
          <text x={chartX(seen / 60) + 11} y={chartY(lift) - raise} fontSize={12} className="fill-current">
            {t(`experiments.sunsetlate.chart.${key}`, { lift: formatNumber(lift, 1, locale) })}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The sketch: the earth's round top far too curved, the eye on it, the light from the Sun bent round it. */
const RAY = {
  width: 330,
  height: 200,
  eye: { x: 56, y: 84 },
  sun: { x: 286, y: 132 },
  radius: 14,
  earth: 420,
} as const;

/** Why the Sun is seen though the earth is in the way: its light bends, and the eye looks back along the light's last bit. */
export function RayView() {
  const { t } = useTranslation();
  const words = (key: string) => t(`experiments.sunsetlate.ray.${key}`);
  const { eye, sun, radius, earth } = RAY;
  return (
    <svg
      viewBox={`0 0 ${RAY.width} ${RAY.height}`}
      role="img"
      aria-label={t("experiments.sunsetlate.view_ray")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect {...wide(RAY.width)} height={RAY.height} fill={DUSK} />
      <circle cx={eye.x} cy={eye.y + 5 + earth} r={earth} fill={SEA} />
      <line x1={eye.x} y1={eye.y} x2={sun.x} y2={eye.y} stroke={PALE} strokeWidth={1.5} strokeDasharray="4 4" />
      <path d={`M${sun.x},${sun.y}Q176,${eye.y} ${eye.x},${eye.y}`} fill="none" stroke={SUN} strokeWidth={2.5} />
      <circle cx={sun.x} cy={eye.y} r={radius} fill={SUN} />
      <circle cx={sun.x} cy={sun.y} r={radius} fill={DUSK} stroke={PALE} strokeWidth={1.5} strokeDasharray="4 3" />
      <circle cx={eye.x} cy={eye.y} r={4} fill={PALE} />
      <text x={eye.x} y={eye.y - 14} fontSize={12.5} textAnchor="middle" fill={PALE}>
        {words("eye")}
      </text>
      <text x={RAY.width - 12} y={eye.y - radius - 10} fontSize={12.5} textAnchor="end" fill={PALE}>
        {words("image")}
      </text>
      <text x={RAY.width - 12} y={RAY.height - 14} fontSize={12.5} textAnchor="end" fill={PALE}>
        {words("truly")}
      </text>
      <text x={eye.x} y={RAY.height - 40} fontSize={12.5} textAnchor="middle" fill={PALE}>
        {words("earth")}
      </text>
    </svg>
  );
}
