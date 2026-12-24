/**
 * The drawings of the page "The same grey twice": `SceneView`, `RampView`, `SpreadChart`.
 *
 * Apart from `samegrey-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `samegrey-sections.tsx` the text below it, and this file
 * the drawings. The scene is drawn in its own greys in either appearance, and no word stands on
 * it: the greys are the exhibit.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { LEVEL_MAX, spreadPath, type Scene } from "./simulate/samegrey";
import { STAGE, VIEW_FRAME } from "./stage";

const VIEW = { width: 560, height: 300 } as const;
const MIDDLE = VIEW.height / 2;
/** A patch's width on the two grounds and in the stripes, which are as wide. */
const PATCH = 80;
const STRIPE = 40;
/** The stripes the two patches lie in, counted from the left; the even ones are dark. */
const LEFT_STRIPE = 4;
const RIGHT_STRIPE = 9;
/** The sheet's own grey, and how tall the strip of the patches' greys across it is. */
const SHEET = 225;
const BRIDGE = 28;
const GROUNDS_HUE = 0;
const STRIPES_HUE = 3;

const grey = (level: number) => `rgb(${level} ${level} ${level})`;

/** What lies round the patches: two grounds, or fourteen stripes. */
function Surroundings({ scene }: { scene: Scene }) {
  if (scene.scene === "grounds") {
    const half = VIEW.width / 2;
    return (
      <>
        <rect width={half} height={VIEW.height} fill={grey(scene.dark)} />
        <rect x={half} width={half} height={VIEW.height} fill={grey(scene.light)} />
      </>
    );
  }
  return (
    <>
      {Array.from({ length: VIEW.width / STRIPE }, (_, k) => (
        <rect
          key={k}
          x={k * STRIPE}
          width={STRIPE}
          height={VIEW.height}
          fill={grey(k % 2 === 0 ? scene.dark : scene.light)}
        />
      ))}
    </>
  );
}

/**
 * The two patches, the left one in the dark and the right one in the light. `covered` (0 to 1) is
 * how much of the sheet lies over everything but the patches; a strip across it, its left half the
 * left patch's grey and its right half the right one's, brings the two together.
 */
export function SceneView({ scene, covered }: { scene: Scene; covered: number }) {
  const { t } = useTranslation();
  const stripes = scene.scene === "stripes";
  const width = stripes ? STRIPE : PATCH;
  const height = stripes ? STRIPE * scene.height : PATCH;
  const leftX = stripes ? LEFT_STRIPE * STRIPE : VIEW.width / 4 - PATCH / 2;
  const rightX = stripes ? RIGHT_STRIPE * STRIPE : (3 * VIEW.width) / 4 - PATCH / 2;
  const half = VIEW.width / 2;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t(`experiments.samegrey.view_${covered > 0.5 ? "covered" : scene.scene}`)}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
      shapeRendering="crispEdges"
    >
      <Surroundings scene={scene} />
      {covered > 0 && (
        <g opacity={covered}>
          <rect width={VIEW.width} height={VIEW.height} fill={grey(SHEET)} />
          <rect x={leftX} y={MIDDLE - BRIDGE / 2} width={half - leftX} height={BRIDGE} fill={grey(scene.left)} />
          <rect x={half} y={MIDDLE - BRIDGE / 2} width={rightX - half} height={BRIDGE} fill={grey(scene.right)} />
        </g>
      )}
      <rect x={leftX} y={MIDDLE - height / 2} width={width} height={height} fill={grey(scene.left)} />
      <rect x={rightX} y={MIDDLE - height / 2} width={width} height={height} fill={grey(scene.right)} />
    </svg>
  );
}

/** The ramp in its own units: every grey from 0 to 255 along the bar, and the labels' rows. */
const RAMP = { width: 560, height: 118, x: 25, length: 510, top: 34, bottom: 60, right: 80, filter: 108 } as const;
/** How far a label's middle stays from the drawing's ends. */
const LABEL_ROOM = 105;
const rampX = (level: number) => RAMP.x + (RAMP.length * level) / LEVEL_MAX;
const inside = (x: number) => Math.min(RAMP.width - LABEL_ROOM, Math.max(LABEL_ROOM, x));

/**
 * Where the greys lie between black and white: the left patch's above the bar, the right one's
 * and the one the filter would ask for under it. While a match is on (`hidden`) only the right one.
 */
export function RampView({ scene, match, hidden }: { scene: Scene; match: number | null; hidden: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  const r = (key: string, level: number) =>
    t(`experiments.samegrey.ramp.${key}`, { n: formatNumber(level, 0, locale) });
  const left = rampX(scene.left);
  const right = rampX(scene.right);
  // The right patch's words stand on the side the filter's dashed line is not.
  const asked = hidden ? null : match;
  const wordsLeft = asked === null || asked >= scene.right;
  return (
    <svg
      viewBox={`0 0 ${RAMP.width} ${RAMP.height}`}
      role="img"
      aria-label={t("experiments.samegrey.view_ramp")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <defs>
        <linearGradient id={id}>
          <stop offset="0" stopColor={grey(0)} />
          <stop offset="1" stopColor={grey(LEVEL_MAX)} />
        </linearGradient>
      </defs>
      <rect
        x={RAMP.x}
        y={RAMP.top}
        width={RAMP.length}
        height={RAMP.bottom - RAMP.top}
        fill={`url(#${id})`}
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <g className="fill-current" fontSize={14}>
        {!hidden && (
          <>
            <path d={`M${left},${RAMP.top} l-5,-9 h10 z`} />
            <text x={inside(left)} y={18} textAnchor="middle">
              {r("left", scene.left)}
            </text>
          </>
        )}
        <path d={`M${right},${RAMP.bottom} l-5,9 h10 z`} />
        <text x={right + (wordsLeft ? -9 : 9)} y={RAMP.right} textAnchor={wordsLeft ? "end" : "start"}>
          {r("right", scene.right)}
        </text>
        {asked !== null && (
          <>
            <line
              x1={rampX(asked)}
              x2={rampX(asked)}
              y1={RAMP.bottom}
              y2={RAMP.filter - 13}
              stroke="currentColor"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            <text x={inside(rampX(asked))} y={RAMP.filter} textAnchor="middle">
              {r("filter", asked)}
            </text>
          </>
        )}
      </g>
    </svg>
  );
}

/** What the filter asks of the right patch, on the grounds and in the stripes, by its surround's spread. */
export function SpreadChart({ scene }: { scene: Scene }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.samegrey.chart.${key}`);
  const rows = spreadPath(scene).map(([spread, grounds, stripes]) => ({ spread, grounds, stripes }));
  const series = [
    { key: "grounds", label: c("grounds"), color: hue(GROUNDS_HUE) },
    { key: "stripes", label: c("stripes"), color: hue(STRIPES_HUE) },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: c("shift"), format: (v) => formatNumber(v, 0, locale), includeZero: true }]}
        x={{ key: "spread", title: c("spread"), format: (v) => formatNumber(v, 1, locale) }}
        references={[{ axis: "y", value: 0, label: c("none") }]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}
