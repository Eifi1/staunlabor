/**
 * The drawings of the ground that turns to soup: `SceneView`, `PressureChart` and `GrainsView`.
 *
 * Apart from `liquefaction-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `liquefaction-sections.tsx` the text below it, and this file the drawings. The depths, the water's share, the soup's top and the shaft's
 * rise are the port's (`simulate/liquefaction.ts`); how far the house leans and how the ground sways are drawn by a rule of this file.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DEEPEST_M, profile, SHAFT_M, type GroundFigures, type Layer, type Setup } from "./simulate/liquefaction";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const SOUP_HUE = 1;
const SAND = "rgb(217,190,140)";
const GRAIN = "rgb(140,104,60)";
const WALL = "rgb(176,84,66)";
const WALL_EDGE = "rgb(110,48,38)";
const PANE = "rgb(236,226,196)";
const INK = "rgb(40,32,24)";
const PLATE = "rgb(248,240,222)";

/** The scene in its own units: the ground's surface, how many a metre of depth takes, and where house, shaft, words and ruler stand. */
const VIEW = {
  width: 400,
  height: 338,
  surface: 126,
  perM: 17,
  house: 92,
  shaft: 206,
  words: 246,
  ruler: 358,
} as const;
const HOUSE = { half: 42, high: 70 } as const;
const SHAFT_HALF = 11;
/** The ground is drawn this far past the scene on both sides: it sways, and on a wide screen the frame is wider than the scene. */
const BEYOND = 400;
/** The house leans the more, the more of the uppermost metres is soup: by this many degrees and units down where all of them are. */
const LEANS = { metres: 8, degrees: 30, sinks: 10 } as const;
/** How far the ground is drawn swaying for each g of its strongest jolt, and at most, in units. */
const SWAY = { perG: 22, most: 7 } as const;

const yOf = (z: number) => VIEW.surface + z * VIEW.perM;

const GRAINS = Array.from({ length: 150 }, (_, i) => ({
  x: 4 + ((i * 0.618034) % 1) * (VIEW.ruler - 10),
  z: 0.25 + ((i * 0.754878) % 1) * (DEEPEST_M - 0.4),
  size: 2.2 + 1.3 * ((i * 0.381966) % 1),
}));

/** The share of the uppermost metres that is soup, 0 to 1: what the drawn house leans by. */
function softUnder(shown: GroundFigures): number {
  if (shown.soup_top_m === null || shown.soup_foot_m === null) return 0;
  return Math.max(0, Math.min(shown.soup_foot_m, LEANS.metres) - shown.soup_top_m) / LEANS.metres;
}

/** The house, its foot behind the ground: upright, or leaning over its middle. */
function House({ shown }: { shown: GroundFigures }) {
  const soft = softUnder(shown);
  const { half, high } = HOUSE;
  return (
    <g
      transform={`translate(${VIEW.house} ${(VIEW.surface + LEANS.sinks * soft).toFixed(1)}) rotate(${(LEANS.degrees * soft).toFixed(1)})`}
    >
      <rect x={-half} y={-high} width={2 * half} height={high + 6} fill={WALL} stroke={WALL_EDGE} strokeWidth={2} />
      {[0, 1, 2].flatMap((floor) =>
        [-1.5, -0.5, 0.5, 1.5].map((place) => (
          <rect
            key={`${floor} ${place}`}
            x={place * 19 - 5}
            y={10 + floor * 21 - high}
            width={10}
            height={11}
            fill={PANE}
          />
        )),
      )}
    </g>
  );
}

/** The sand from the surface down, bluer the more of the grains' load the water carries, its grains adrift where they carry nothing. */
function Ground({ setup, layers, cycles }: { setup: Setup; layers: readonly Layer[]; cycles: number }) {
  const hue = useChartHue();
  const wet = useId();
  const top = yOf(setup.water_m);
  const foot = yOf(DEEPEST_M);
  const shades = layers.filter((layer, i) => layer.z > setup.water_m && (i % 3 === 0 || layer.z === DEEPEST_M));
  return (
    <g>
      <rect
        x={-BEYOND}
        y={VIEW.surface}
        width={VIEW.width + 2 * BEYOND}
        height={VIEW.height - VIEW.surface}
        fill={SAND}
      />
      <linearGradient id={wet} gradientUnits="userSpaceOnUse" x1={0} y1={top} x2={0} y2={foot}>
        {shades.map(({ z, share }) => (
          <stop
            key={z}
            offset={(yOf(z) - top) / (foot - top)}
            stopColor={hue(WATER_HUE)}
            stopOpacity={0.12 + 0.5 * share}
          />
        ))}
      </linearGradient>
      <rect x={-BEYOND} y={top} width={VIEW.width + 2 * BEYOND} height={VIEW.height - top} fill={`url(#${wet})`} />
      {GRAINS.map(({ x, z, size }, i) => {
        const adrift = layers[Math.round((z / DEEPEST_M) * (layers.length - 1))].share >= 1;
        const drift = adrift ? 3 * Math.sin(1.7 * cycles + i) : 0;
        return <circle key={i} cx={(x + drift).toFixed(1)} cy={yOf(z).toFixed(1)} r={size.toFixed(1)} fill={GRAIN} />;
      })}
      <line x1={-BEYOND} y1={top} x2={VIEW.width + BEYOND} y2={top} stroke={hue(WATER_HUE)} strokeWidth={2} />
    </g>
  );
}

/** The empty shaft in the ground, to scale: hollow, its rim as high above the ground as the soup has lifted it. */
function Shaft({ rise }: { rise: number }) {
  const top = yOf(-rise);
  const high = SHAFT_M * VIEW.perM;
  return (
    <g>
      <rect x={VIEW.shaft - SHAFT_HALF} y={top} width={2 * SHAFT_HALF} height={high} fill={PLATE} />
      <path
        d={`M${VIEW.shaft - SHAFT_HALF},${top} v${high} h${2 * SHAFT_HALF} v${-high}`}
        fill="none"
        stroke={INK}
        strokeWidth={3}
      />
      <line
        x1={VIEW.shaft - SHAFT_HALF - 3}
        y1={top}
        x2={VIEW.shaft + SHAFT_HALF + 3}
        y2={top}
        stroke={INK}
        strokeWidth={4}
      />
    </g>
  );
}

/** A word on the ground, on a plate of its own so that no grain runs through it. */
function Plate({ y, text, bold = false }: { y: number; text: string; bold?: boolean }) {
  return (
    <g>
      <rect x={VIEW.words - 4} y={y - 12} width={VIEW.ruler - VIEW.words - 2} height={16} rx={3} fill={PLATE} />
      <text x={VIEW.words} y={y} fontSize={12} fontWeight={bold ? 700 : 400} fill={INK}>
        {text}
      </text>
    </g>
  );
}

/** The depth every three metres at the right, and the depth looked at, dashed across. */
function Ruler({ depth }: { depth: number }) {
  return (
    <g>
      <line
        x1={-BEYOND}
        y1={yOf(depth)}
        x2={VIEW.ruler}
        y2={yOf(depth)}
        stroke={INK}
        strokeWidth={1.5}
        strokeDasharray="6 4"
      />
      <rect x={VIEW.ruler} y={VIEW.surface} width={VIEW.width + BEYOND} height={VIEW.height} fill={PLATE} />
      <line x1={VIEW.ruler} y1={VIEW.surface} x2={VIEW.ruler} y2={VIEW.height} stroke={INK} />
      {[3, 6, 9, 12].map((z) => (
        <g key={z}>
          <line x1={VIEW.ruler} y1={yOf(z)} x2={VIEW.ruler + 5} y2={yOf(z)} stroke={INK} />
          <text x={VIEW.ruler + 8} y={yOf(z) + 4} fontSize={12} fill={INK}>
            {`${z}\u00a0m`}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * A cut through the ground, 12 m deep, after `cycles` of shaking: the sand, the ground water, the soup, its lower
 * edge too where it ends above the picture's; a house on it, which leans by the
 * share of soup below, and an empty shaft in it, which floats up.
 */
export function SceneView({
  setup,
  shown,
  layers,
  cycles,
}: {
  setup: Setup;
  shown: GroundFigures;
  layers: readonly Layer[];
  cycles: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (value: number) => formatNumber(value, 1, locale);
  const w = (key: string, values?: Record<string, string>) => t(`experiments.liquefaction.scene.${key}`, values);
  const over = cycles >= shown.cycles;
  const sway = over ? 0 : Math.min(SWAY.most, SWAY.perG * setup.accel_g) * Math.sin(2 * Math.PI * cycles);
  const waterWord = yOf(setup.water_m) + 16;
  const top = shown.soup_top_m;
  const foot = shown.soup_foot_m;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.liquefaction.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g transform={`translate(${sway.toFixed(1)} 0)`}>
        <House shown={shown} />
        <Ground setup={setup} layers={layers} cycles={cycles} />
        {top !== null && (
          <line
            x1={-BEYOND}
            y1={yOf(top)}
            x2={VIEW.width + BEYOND}
            y2={yOf(top)}
            stroke={hue(SOUP_HUE)}
            strokeWidth={3}
          />
        )}
        {foot !== null && foot < DEEPEST_M && (
          <line
            x1={-BEYOND}
            y1={yOf(foot)}
            x2={VIEW.width + BEYOND}
            y2={yOf(foot)}
            stroke={hue(SOUP_HUE)}
            strokeWidth={3}
          />
        )}
        <Shaft rise={shown.rise_m} />
      </g>
      <Ruler depth={setup.depth_m} />
      <Plate y={waterWord} text={w("water")} />
      {top !== null && foot !== null && (
        // In a thin band the word stands in its middle, not below it.
        <Plate
          y={Math.min(VIEW.height - 6, Math.max(Math.min(yOf(top) + 18, yOf((top + foot) / 2) + 4), waterWord + 19))}
          text={w("soup")}
          bold
        />
      )}
      <text x={186} y={98} fontSize={12} className="fill-current">
        {w("shaft")}
      </text>
      <text x={12} y={20} fontSize={13} className="fill-current">
        {w("cycle", { n: n(cycles), whole: n(shown.cycles) })}
      </text>
    </svg>
  );
}

const CHART = { width: 360, height: 270, left: 34, right: 346, top: 28, foot: 228, mostKpa: 240 } as const;

/** The chart's three words with their colours, in the corner that the lines leave free. */
function Legend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.liquefaction.chart.${key}`);
  return (
    <g fontSize={12} className="fill-current">
      <rect x={178} y={29} width={178} height={52} fill="var(--bg-surface-2)" />
      <rect x={184} y={33} width={12} height={10} fill={SAND} stroke={GRAIN} />
      <text x={202} y={42}>
        {c("grains")}
      </text>
      <rect x={184} y={50} width={12} height={10} fill={hue(WATER_HUE)} fillOpacity={0.55} />
      <text x={202} y={59}>
        {c("water")}
      </text>
      <line x1={182} y1={72} x2={198} y2={72} stroke={hue(WATER_HUE)} strokeWidth={2} strokeDasharray="4 3" />
      <text x={202} y={76}>
        {c("before")}
      </text>
    </g>
  );
}

/** Who carries the load at every depth: the water's part from the left, the grains' up to the whole; dashed the water's part at rest. */
export function PressureChart({ setup, layers }: { setup: Setup; layers: readonly Layer[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (kpa: number) => CHART.left + (kpa / CHART.mostKpa) * (CHART.right - CHART.left);
  const y = (z: number) => CHART.top + (z / DEEPEST_M) * (CHART.foot - CHART.top);
  const line = (of: (layer: Layer) => number) =>
    layers.map((layer) => `${x(of(layer)).toFixed(1)},${y(layer.z).toFixed(1)}`).join(" ");
  const corner = `${x(0)},${y(DEEPEST_M)} ${x(0)},${y(0)}`;
  // At rest the water weighs on itself alone: a straight line from its table down.
  const atRest = profile(setup, 0)[layers.length - 1].water_kpa;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.liquefaction.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={`${line((l) => l.load_kpa)} ${corner}`} fill={SAND} stroke={GRAIN} strokeWidth={1.5} />
      <polygon points={`${line((l) => l.water_kpa)} ${corner}`} fill="var(--bg-surface-2)" />
      <polygon points={`${line((l) => l.water_kpa)} ${corner}`} fill={hue(WATER_HUE)} fillOpacity={0.55} />
      <line
        x1={x(0)}
        y1={y(setup.water_m)}
        x2={x(atRest)}
        y2={y(DEEPEST_M)}
        stroke={hue(WATER_HUE)}
        strokeWidth={2}
        strokeDasharray="4 3"
      />
      <line
        x1={CHART.left}
        y1={y(setup.depth_m)}
        x2={CHART.right}
        y2={y(setup.depth_m)}
        stroke="currentColor"
        strokeDasharray="6 4"
      />
      <path d={`M${CHART.left},${CHART.top} V${CHART.foot} H${CHART.right}`} fill="none" stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        {[0, 3, 6, 9, 12].map((z) => (
          <text key={z} x={CHART.left - 6} y={y(z) + 4} textAnchor="end">
            {z}
          </text>
        ))}
        {[0, 50, 100, 150, 200].map((kpa) => (
          <text key={kpa} x={x(kpa)} y={CHART.foot + 15} textAnchor="middle">
            {kpa}
          </text>
        ))}
        <text x={6} y={15}>
          {t("experiments.liquefaction.chart.depth")}
        </text>
        <text x={CHART.right} y={CHART.foot + 32} textAnchor="end">
          {t("experiments.liquefaction.chart.pressure")}
        </text>
      </g>
      <Legend />
    </svg>
  );
}

/** Two boxes of sand, five rows of six grains each: their radius, and the room between two where they bear one another and where they float. */
const BOX = { width: 360, height: 190, wide: 156, high: 140, top: 12, grain: 11 } as const;
const PLACES = [0, 1, 2, 3, 4, 5];
const PILE = [0, 1, 2, 3, 4].flatMap((row) => PLACES.map((place) => ({ row, place })));

/** The grains before, each on the one below, the load going straight down through them; and in the soup, where none touches another. */
export function GrainsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const g = (key: string) => t(`experiments.liquefaction.grains.${key}`);
  const boxes = [
    { key: "before", left: 14, floats: false },
    { key: "soup", left: 190, floats: true },
  ];
  return (
    <svg
      viewBox={`0 0 ${BOX.width} ${BOX.height}`}
      role="img"
      aria-label={t("experiments.liquefaction.view_grains")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {boxes.map(({ key, left, floats }) => (
        <g key={key}>
          <rect
            x={left}
            y={BOX.top}
            width={BOX.wide}
            height={BOX.high}
            fill={hue(WATER_HUE)}
            fillOpacity={floats ? 0.6 : 0.2}
            stroke="currentColor"
          />
          {PILE.map(({ row, place }, i) => (
            <circle
              key={i}
              cx={left + (floats ? 15.5 + place * 25 + Math.sin(3 * i) : 23 + place * 22)}
              cy={BOX.top + BOX.high - 11 - (floats ? row * 27 + 1 + Math.cos(5 * i) : row * 22)}
              r={BOX.grain}
              fill={SAND}
              stroke={GRAIN}
            />
          ))}
          {!floats &&
            PLACES.map((place) => (
              <line
                key={place}
                x1={left + 23 + place * 22}
                y1={BOX.top + 41}
                x2={left + 23 + place * 22}
                y2={BOX.top + BOX.high}
                stroke={INK}
                strokeWidth={2.5}
              />
            ))}
          <text
            x={left + BOX.wide / 2}
            y={BOX.top + BOX.high + 20}
            fontSize={12}
            textAnchor="middle"
            className="fill-current"
          >
            {g(key)}
          </text>
        </g>
      ))}
    </svg>
  );
}
