/**
 * The drawings of the dress's page: `DressView`, `LampChart`, `PairView`. The page (`thedress-page.tsx`) holds the state and
 * the play, `thedress-sections.tsx` the text below it. Every colour drawn is the port's (`simulate/thedress.ts`): the pixels
 * as they were measured, or what is left of them once the lamp is divided out. The dress is this site's own drawing.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, linearRgb, onScreen } from "./simulate/colour";
import { figures, KELVIN, PIXELS, pixelXyz, type DressFigures, type Lamp } from "./simulate/thedress";
import { STAGE, VIEW_FRAME } from "./stage";

const LAMP_HUE = 2;

type Xyz = readonly [number, number, number];

/** This light as the screen shows it, times what a surface gives back. */
const paint = (xyz: Xyz, share = 1) => css(onScreen(linearRgb(xyz.map((v) => v * share))));

/** The pixels' two colours: the same in every drawing, whatever the lamp. */
const PIXEL_COLOURS = { cloth: paint(pixelXyz("cloth")), lace: paint(pixelXyz("lace")) };
/** White daylight as bright as the screen's white. */
const DAYLIGHT: Xyz = [0.3127 / 0.329, 1, (1 - 0.3127 - 0.329) / 0.329];
/** What the wall and the sheet of paper give back of the light on them. */
const WALL_SHARE = 0.12;
const PAPER_SHARE = 0.95;

/** Two rooms side by side, in the drawing's own units; the dress's middle and the paper's place are from a room's left. */
const SCENE = { width: 560, height: 300, left: 12, right: 288, top: 30, room: 260, tall: 232, title: 20, foot: 284 };
const DRESS = { middle: 160, top: 16 };
const PAPER = { x: 22, y: 42, width: 48, height: 64 };

/** The dress about its middle, from the shoulders down. */
const OUTLINE =
  "M-34,0 L-20,0 Q0,28 20,0 L34,0 Q30,30 38,52 Q26,88 32,112 L50,206 L-50,206 L-32,112 Q-26,88 -38,52 Q-30,30 -34,0 Z";
/** The bands of lace: how far down they begin, and how high they are. */
const BANDS = [
  [40, 13],
  [84, 11],
  [114, 13],
  [148, 13],
  [184, 22],
] as const;

/** A wall and a sheet of white paper in one light, and the dress before them in the two colours given. */
function Room({ x, light, cloth, lace }: { x: number; light: Xyz; cloth: string; lace: string }) {
  const clip = useId();
  return (
    <g transform={`translate(${x} ${SCENE.top})`}>
      <rect width={SCENE.room} height={SCENE.tall} rx={6} fill={paint(light, WALL_SHARE)} />
      <rect
        x={PAPER.x}
        y={PAPER.y}
        width={PAPER.width}
        height={PAPER.height}
        fill={paint(light, PAPER_SHARE)}
        stroke="currentColor"
        strokeWidth={0.8}
      />
      <g transform={`translate(${DRESS.middle} ${DRESS.top})`}>
        <clipPath id={clip}>
          <path d={OUTLINE} />
        </clipPath>
        <g clipPath={`url(#${clip})`}>
          <rect x={-60} y={0} width={120} height={206} fill={cloth} />
          {BANDS.map(([y, height]) => (
            <rect key={y} x={-60} y={y} width={120} height={height} fill={lace} />
          ))}
        </g>
        <path d={OUTLINE} fill="none" stroke="currentColor" strokeWidth={1.2} strokeLinejoin="round" />
      </g>
    </g>
  );
}

/** The words above and below the two rooms. */
function Words({ titles, feet }: { titles: [string, string]; feet: [string, string] }) {
  return (
    <>
      {[SCENE.left, SCENE.right].map((x, k) => (
        <g key={x} fontSize={14} textAnchor="middle" className="fill-current">
          <text x={x + SCENE.room / 2} y={SCENE.title} fontWeight={600}>
            {titles[k]}
          </text>
          <text x={x + SCENE.room / 2} y={SCENE.foot}>
            {feet[k]}
          </text>
        </g>
      ))}
    </>
  );
}

/** The two colours' names, joined. */
function useNames(): (now: DressFigures) => string {
  const { t } = useTranslation();
  return (now) =>
    t("experiments.thedress.scene.names", {
      cloth: t(`experiments.thedress.names.${now.cloth.name}`),
      lace: t(`experiments.thedress.names.${now.lace.name}`),
    });
}

/** Left the pixels, always the same, in a room lit by the lamp assumed; right what is left of them in white daylight. */
export function DressView({ now }: { now: DressFigures }) {
  const { t } = useTranslation();
  const names = useNames();
  const s = (key: string) => t(`experiments.thedress.scene.${key}`);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.thedress.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Room x={SCENE.left} light={now.lamp_xyz} {...PIXEL_COLOURS} />
      <Room x={SCENE.right} light={DAYLIGHT} cloth={paint(now.cloth.xyz)} lace={paint(now.lace.xyz)} />
      <Words titles={[s("pixels"), s("daylight")]} feet={[s("same"), now.possible ? names(now) : s("impossible")]} />
    </svg>
  );
}

/** The same pixels under a cool lamp and under a warm one, a band of the cloth's colour joining the two dresses. */
export function PairView({ lamps }: { lamps: readonly [Lamp, Lamp] }) {
  const { t } = useTranslation();
  const names = useNames();
  const [cool, warm] = [figures(lamps[0]), figures(lamps[1])];
  const from = SCENE.left + DRESS.middle;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.thedress.view_pair")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Room x={SCENE.left} light={cool.lamp_xyz} {...PIXEL_COLOURS} />
      <Room x={SCENE.right} light={warm.lamp_xyz} {...PIXEL_COLOURS} />
      <rect
        x={from}
        y={SCENE.top + DRESS.top + 63}
        width={SCENE.right + DRESS.middle - from}
        height={12}
        fill={PIXEL_COLOURS.cloth}
      />
      <Words
        titles={[t("experiments.thedress.play.cool"), t("experiments.thedress.play.warm")]}
        feet={[names(cool), names(warm)]}
      />
    </svg>
  );
}

/** The CIE's chart, the piece of it the lamps lie in, in the drawing's own units. */
const CHART = { width: 320, height: 240, left: 40, right: 306, top: 24, base: 196 };
const SPAN = { x: [0.24, 0.47], y: [0.22, 0.44] } as const;
/** The lamps marked on the curve, K, and how many pieces it is drawn in. */
const MARKED = [3000, 5000, 10_000];
const PIECES = 48;

const chartX = (x: number) => CHART.left + ((x - SPAN.x[0]) / (SPAN.x[1] - SPAN.x[0])) * (CHART.right - CHART.left);
const chartY = (y: number) => CHART.base - ((y - SPAN.y[0]) / (SPAN.y[1] - SPAN.y[0])) * (CHART.base - CHART.top);

/** The chart's frame with its numbers. */
function Axes() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g fontSize={9} className="fill-current">
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {[0.25, 0.3, 0.35, 0.4, 0.45].map((x) => (
        <g key={x}>
          <line x1={chartX(x)} y1={CHART.base} x2={chartX(x)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={chartX(x)} y={CHART.base + 15} textAnchor="middle">
            {formatNumber(x, 2, locale)}
          </text>
        </g>
      ))}
      {[0.25, 0.3, 0.35, 0.4].map((y) => (
        <g key={y}>
          <line x1={CHART.left - 4} y1={chartY(y)} x2={CHART.left} y2={chartY(y)} stroke="currentColor" />
          <text x={CHART.left - 7} y={chartY(y) + 3} textAnchor="end">
            {formatNumber(y, 2, locale)}
          </text>
        </g>
      ))}
      <text x={4} y={13}>
        {t("experiments.thedress.chart.y")}
      </text>
      <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
        {t("experiments.thedress.chart.x")}
      </text>
    </g>
  );
}

/** Where the lamps lie among all colours, from the reddish to the bluish end, the dress's two colours, and the lamp assumed. */
export function LampChart({ now }: { now: DressFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { curve, marks } = useMemo(() => {
    const place = (kelvin: number) => figures({ kelvin, level: 1 }).lamp_xy;
    const at = (k: number) => Math.min(KELVIN[1], KELVIN[0] * (KELVIN[1] / KELVIN[0]) ** (k / PIECES));
    return {
      curve: Array.from({ length: PIECES + 1 }, (_, k) => place(at(k))),
      marks: MARKED.map((kelvin) => ({ kelvin, xy: place(kelvin) })),
    };
  }, []);
  // The cloth's name stands above its dot, the lace's to the left: both off the curve.
  const parts = [
    { key: "cloth", xy: PIXELS.cloth, dx: 8, dy: -12 },
    { key: "lace", xy: PIXELS.lace, dx: -10, dy: 3 },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.thedress.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes />
      <polyline
        points={curve.map(([x, y]) => `${chartX(x).toFixed(1)},${chartY(y).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(LAMP_HUE)}
        strokeWidth={2}
      />
      {marks.map(({ kelvin, xy: [x, y] }) => (
        <g key={kelvin}>
          <circle cx={chartX(x)} cy={chartY(y)} r={2.2} fill={hue(LAMP_HUE)} />
          <text x={chartX(x) + 7} y={chartY(y) + 13} fontSize={9} className="fill-current">
            {`${formatNumber(kelvin, 0, locale)}\u00a0K`}
          </text>
        </g>
      ))}
      {parts.map(({ key, xy: [x, y], dx, dy }) => (
        <g key={key}>
          <circle cx={chartX(x)} cy={chartY(y)} r={5} fill={PIXEL_COLOURS[key]} stroke="currentColor" />
          <text x={chartX(x) + dx} y={chartY(y) + dy} fontSize={10} textAnchor="end" className="fill-current">
            {t(`experiments.thedress.chart.${key}`)}
          </text>
        </g>
      ))}
      <circle
        cx={chartX(now.lamp_xy[0])}
        cy={chartY(now.lamp_xy[1])}
        r={8}
        fill="none"
        stroke={hue(LAMP_HUE)}
        strokeWidth={2}
      />
    </svg>
  );
}
