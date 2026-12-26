/**
 * The drawings of the green flash's page: `SceneView`, `SettingChart`, `ImagesView`.
 *
 * Apart from `greenflash-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `greenflash-sections.tsx` the text below it. Every number drawn is the port's (`simulate/greenflash.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { css, lamp, onScreen } from "./simulate/colour";
import {
  between,
  edgeOf,
  leftLight,
  seconds,
  SEMI_ARCMIN,
  skyOver,
  type GreenflashFigures,
  type Setup,
  type Sky,
} from "./simulate/greenflash";
import { hue, SUN_K } from "./simulate/sky";
import { laserColour } from "./simulate/slits";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene: 30 units a minute of arc, the sea's horizon at `sea`. */
const SCENE = { width: 330, height: 264, sea: 216, middle: 165, perArcmin: 30 } as const;
/** The dusk and the sea, the same by day and by night, and the words on them. */
const DUSK = "#2a2233";
const SEA = "#12212c";
const PALE = "#ece7dc";
/** A ground three views wide: on a low window the view is narrower than its frame, and the sky must still fill it. */
const wide = (width: number) => ({ x: -width, width: 3 * width });
/** The colours the sun is painted in, nm, the most bent first: each covers what the next ones leave. */
const PAINTED = Array.from({ length: 14 }, (_, k) => 440 + 20 * k);
/** Places between two that the engine computes, so that a strip's round end is round. */
const FINER = 3;

/** The outline of the sun in one colour, as an SVG path: at every height in the sky as wide as the sun is where that light comes from. */
function outline(sky: Sky, edge: number, nm: number): string {
  const share = between(nm);
  const middle = sky.red_last + edge - SEMI_ARCMIN;
  const truly = sky.red.map((red, k) => red + share * (sky.green[k] - red) - middle);
  const rows: [number, number][] = [];
  for (let k = 0; k + 1 < truly.length; k += 1) {
    for (let i = 0; i < FINER; i += 1) {
      const from = truly[k] + ((truly[k + 1] - truly[k]) * i) / FINER;
      const to = truly[k] + ((truly[k + 1] - truly[k]) * (i + 1)) / FINER;
      const place = (k + i / FINER) * (sky.apparent[1] - sky.apparent[0]);
      const step = (sky.apparent[1] - sky.apparent[0]) / FINER;
      if (from < SEMI_ARCMIN) rows.push([place, Math.sqrt(Math.max(0, SEMI_ARCMIN ** 2 - from ** 2))]);
      // The edge between two places: the strip begins or ends there, with no width.
      if (from < SEMI_ARCMIN !== to < SEMI_ARCMIN) rows.push([place + (step * (SEMI_ARCMIN - from)) / (to - from), 0]);
    }
  }
  if (rows.length < 2) return "";
  const at = ([place, half]: [number, number], side: number) =>
    `${(SCENE.middle + side * half * SCENE.perArcmin).toFixed(1)},${(SCENE.sea - place * SCENE.perArcmin).toFixed(1)}`;
  return `M${rows.map((row) => at(row, 1)).join("L")}L${[...rows]
    .reverse()
    .map((row) => at(row, -1))
    .join("L")}Z`;
}

/**
 * The last of the sun over the sea, as through strong field glasses: each colour's image of it, the red ones last and so on
 * top, in the colour of the light that is left where they are gone; below, on the water, a minute of arc to measure by.
 */
export function SceneView({ setup, shown, edge }: { setup: Setup; shown: GreenflashFigures; edge: number }) {
  const { t } = useTranslation();
  const sky = skyOver(setup.warm_k, setup.eye_m);
  const colours = useMemo(() => {
    const sun = lamp(SUN_K);
    return PAINTED.map((nm) => css(hue(sun, leftLight(shown.haze_depth, nm + 10))));
  }, [shown.haze_depth]);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.greenflash.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect {...wide(SCENE.width)} height={SCENE.height} fill={DUSK} />
      {PAINTED.map((nm, k) => (
        <path key={nm} d={outline(sky, edge, nm)} fill={colours[k]} />
      ))}
      <rect {...wide(SCENE.width)} y={SCENE.sea} height={SCENE.height - SCENE.sea} fill={SEA} />
      <path
        d={`M12,${SCENE.sea + 18}v10m0,-5h${SCENE.perArcmin}m0,-5v10`}
        fill="none"
        stroke={PALE}
        strokeWidth={1.5}
      />
      <text x={12 + SCENE.perArcmin + 8} y={SCENE.sea + 27} fontSize={11.5} fill={PALE}>
        {t("experiments.greenflash.scene.scale")}
      </text>
    </svg>
  );
}

/** The chart: its rows from red to blue, and its ends as the sun's edge over the red's setting, minutes of arc. */
const CHART = { width: 330, height: 206, left: 52, right: 318, top: 12, row: 14, from: 0.3, to: -0.45 } as const;
const ROWS = Array.from({ length: 12 }, (_, k) => 680 - 20 * k);

/** Until when each colour of the sun is still in view, in seconds from the setting of 600 nm, and where the page is now. */
export function SettingChart({ setup, shown, edge }: { setup: Setup; shown: GreenflashFigures; edge: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const sky = skyOver(setup.warm_k, setup.eye_m);
  const [first, last] = [seconds(setup, sky, CHART.from), seconds(setup, sky, CHART.to)];
  const x = (s: number) =>
    CHART.left + ((Math.min(last, Math.max(first, s)) - first) / (last - first)) * (CHART.right - CHART.left);
  const bottom = CHART.top + ROWS.length * CHART.row;
  const now = x(seconds(setup, sky, edge));
  const ticks = [
    { at: 0, label: `${formatNumber(0, 0, locale)} s` },
    { at: shown.green_s, label: `${formatNumber(shown.green_s, 1, locale)} s` },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.greenflash.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {ROWS.map((nm, k) => (
        <g key={nm}>
          <rect
            x={CHART.left}
            y={CHART.top + k * CHART.row + 1.5}
            width={x(seconds(setup, sky, edgeOf(sky, nm))) - CHART.left}
            height={CHART.row - 3}
            fill={css(onScreen(laserColour(nm)))}
          />
          {k % 2 === 0 && (
            <text
              x={CHART.left - 5}
              y={CHART.top + (k + 0.5) * CHART.row + 4}
              fontSize={11}
              textAnchor="end"
              className="fill-current"
            >
              {`${nm} nm`}
            </text>
          )}
        </g>
      ))}
      <line x1={CHART.left} y1={bottom} x2={CHART.right} y2={bottom} stroke="currentColor" />
      {ticks.map(({ at, label }) => (
        <g key={label}>
          <line x1={x(at)} y1={CHART.top} x2={x(at)} y2={bottom + 4} stroke="currentColor" strokeDasharray="3 3" />
          <text x={x(at)} y={bottom + 17} fontSize={11} textAnchor="middle" className="fill-current">
            {label}
          </text>
        </g>
      ))}
      <line x1={now} y1={CHART.top - 6} x2={now} y2={bottom} stroke="currentColor" strokeWidth={2.5} />
    </svg>
  );
}

/** The sketch of the two images: far too far apart, the sea at the red one's top. */
const SKETCH = { width: 330, height: 170, x: 165, sea: 62, radius: 64, apart: 16 } as const;

/** Why the last bit is green: the green image of the sun stands higher than the red one, which has just set. */
export function ImagesView() {
  const { t } = useTranslation();
  const words = (key: string) => t(`experiments.greenflash.images.${key}`);
  const red = css(onScreen(laserColour(640)));
  const green = css(onScreen(laserColour(530)));
  const { x, sea, radius, apart } = SKETCH;
  return (
    <svg
      viewBox={`0 0 ${SKETCH.width} ${SKETCH.height}`}
      role="img"
      aria-label={t("experiments.greenflash.view_images")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect {...wide(SKETCH.width)} height={SKETCH.height} fill={DUSK} />
      <circle cx={x} cy={sea + radius - apart} r={radius} fill={green} />
      <rect {...wide(SKETCH.width)} y={sea} height={SKETCH.height - sea} fill={SEA} />
      <circle
        cx={x}
        cy={sea + radius - apart}
        r={radius}
        fill="none"
        stroke={green}
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      <circle cx={x} cy={sea + radius} r={radius} fill="none" stroke={red} strokeWidth={1.5} strokeDasharray="4 3" />
      <text x={x} y={30} fontSize={12} textAnchor="middle" fill={PALE}>
        {words("green")}
      </text>
      <text x={x} y={sea + radius + 4} fontSize={12} textAnchor="middle" fill={PALE}>
        {words("red")}
      </text>
      <text x={12} y={sea + 18} fontSize={12} fill={PALE}>
        {words("sea")}
      </text>
    </svg>
  );
}
