/**
 * The drawings of the page about the microwave oven's plate: `PlateView` (the oven from above, the cheese
 * melting, the spots measured), `RingsChart` (the heat by the distance from the plate's middle, at rest and
 * turning), `TrickView` (why the spots lie further apart than half a wavelength) and `DepthView` (how deep
 * the waves reach into water, a potato and ice).
 *
 * Apart from `microwave-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `microwave-sections.tsx` the text below it, and this file the drawings. Every
 * number drawn is the port's (`simulate/microwave.ts`).
 */

import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { lerpHex } from "@eifi1/ui-kit/chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ANGLES,
  DEPTHS_CM,
  powerLeft,
  RINGS,
  ringMeans,
  TURNS,
  wavelengthCm,
  type Food,
  type Gap,
  type HeatMap,
  type Oven,
  type Spot,
} from "./simulate/microwave";
import { STAGE, VIEW_FRAME } from "./stage";

/** The picture in the canvas's pixels, dark in both themes: the oven on the left, the words on the right. */
const SCENE = { width: 1120, height: 640, cx: 322, cy: 320, box: 568, words: 668, font: 34 };
const INK = {
  ground: "#0b1120",
  floor: "#1f2937",
  wall: "#94a3b8",
  text: "#e2e8f0",
  ruler: "#0b1120",
  halo: "#ffffff",
};
/** The cheese: pale while it is solid, from orange to brown once it has melted. */
const CHEESE = { cold: "#faf3d3", warm: "#f0d58a", melted: "#ee9b2d", brown: "#6b2408", most: 3 };
/** The colours are looked up in so many steps, the plate painted in so many pixels across. */
const SHADES = 300;
const PIXELS = 260;

/** What a bite looks like that has taken `dose`: 1 has just melted. */
function cheese(dose: number): string {
  if (dose < 1) return lerpHex(CHEESE.cold, CHEESE.warm, Math.max(0, dose));
  return lerpHex(CHEESE.melted, CHEESE.brown, Math.min(1, (dose - 1) / (CHEESE.most - 1)));
}

const PALETTE = Array.from({ length: SHADES + 1 }, (_, i) => {
  const hex = cheese((i / SHADES) * CHEESE.most).replace("#", "");
  return [0, 2, 4].map((k) => parseInt(hex.slice(k, k + 2), 16));
});

/** The plate's doses, turned by `turned` radians, into the pixels of a small canvas, straight between the places. */
function paintCheese(small: HTMLCanvasElement, taken: number[][], turned: number): void {
  const ctx = small.getContext("2d");
  if (!ctx) return;
  const image = ctx.createImageData(PIXELS, PIXELS);
  const half = PIXELS / 2;
  for (let row = 0; row < PIXELS; row += 1) {
    for (let col = 0; col < PIXELS; col += 1) {
      const [x, y] = [(col + 0.5 - half) / half, (half - row - 0.5) / half];
      const r = Math.hypot(x, y);
      if (r > 1) continue;
      const out = Math.min(RINGS - 1, Math.max(0, r * RINGS - 0.5));
      const ring = Math.min(RINGS - 2, Math.floor(out));
      const angle = ((Math.atan2(y, x) - turned) / (2 * Math.PI)) * ANGLES;
      const place = ((angle % ANGLES) + ANGLES) % ANGLES;
      const j = Math.floor(place) % ANGLES;
      const [u, v, next] = [out - ring, place - Math.floor(place), (j + 1) % ANGLES];
      const inner = taken[ring][j] * (1 - v) + taken[ring][next] * v;
      const outer = taken[ring + 1][j] * (1 - v) + taken[ring + 1][next] * v;
      const dose = inner * (1 - u) + outer * u;
      const [red, green, blue] = PALETTE[Math.min(SHADES, Math.floor((dose / CHEESE.most) * SHADES))];
      image.data.set([red, green, blue, 255], 4 * (row * PIXELS + col));
    }
  }
  ctx.putImageData(image, 0, 0);
}

/** The words on the picture's right, in the reader's language. */
interface Words {
  melted: string;
  share: string;
  solid: string;
  liquid: string;
}

/** The oven's floor and walls, the feed in the right one, and the waves that come out of it. */
function paintOven(ctx: CanvasRenderingContext2D, oven: Oven, scale: number, waves: string): void {
  const [w, d] = [oven.width_cm * scale, oven.depth_cm * scale];
  const [left, top] = [SCENE.cx - w / 2, SCENE.cy - d / 2];
  ctx.fillStyle = INK.ground;
  ctx.fillRect(0, 0, SCENE.width, SCENE.height);
  ctx.fillStyle = INK.floor;
  ctx.fillRect(left, top, w, d);
  ctx.strokeStyle = INK.wall;
  ctx.lineWidth = 8;
  ctx.strokeRect(left - 4, top - 4, w + 8, d + 8);
  const mouth = 7.8 * scale;
  ctx.fillStyle = CHEESE.melted;
  ctx.fillRect(left + w, SCENE.cy - mouth / 2, 8, mouth);
  ctx.fillStyle = INK.text;
  ctx.font = `${SCENE.font}px system-ui, sans-serif`;
  ctx.fillText(`← ${waves}`, left + w + 24, SCENE.cy + 12);
}

/** The plate with its cheese, and a mark on its rim that shows it turning. */
function paintPlate(ctx: CanvasRenderingContext2D, small: HTMLCanvasElement, radius: number, turned: number): void {
  ctx.drawImage(small, SCENE.cx - radius, SCENE.cy - radius, 2 * radius, 2 * radius);
  ctx.strokeStyle = INK.text;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(SCENE.cx, SCENE.cy, radius, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = INK.text;
  ctx.beginPath();
  ctx.arc(SCENE.cx + radius * Math.cos(turned), SCENE.cy - radius * Math.sin(turned), 11, 0, 2 * Math.PI);
  ctx.fill();
}

/** The ruler between two spots, its length written beside its middle on a light ground. */
function paintRuler(ctx: CanvasRenderingContext2D, from: Spot, to: Spot, scale: number, label: string): void {
  const at = (s: Spot) => [SCENE.cx + s.x_cm * scale, SCENE.cy - s.y_cm * scale] as const;
  const [[x1, y1], [x2, y2]] = [at(from), at(to)];
  for (const [colour, width, dot] of [
    [INK.halo, 11, 14],
    [INK.ruler, 5, 9],
  ] as const) {
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    for (const [x, y] of [at(from), at(to)]) {
      ctx.beginPath();
      ctx.arc(x, y, dot, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  ctx.font = `600 ${SCENE.font}px system-ui, sans-serif`;
  const wide = ctx.measureText(label).width + 24;
  // Left of the ruler; right of it where two spots near the left wall would push the words off the picture.
  const [middle, y] = [(x1 + x2) / 2, (y1 + y2) / 2 - 24];
  const x = middle - wide - 22 < 8 ? middle + 22 : middle - wide - 22;
  ctx.fillStyle = INK.halo;
  ctx.fillRect(x, y, wide, 48);
  ctx.fillStyle = INK.ruler;
  ctx.fillText(label, x + 12, y + 36);
}

/** On the right: how much has melted, and what the colours mean. */
function paintWords(ctx: CanvasRenderingContext2D, words: Words): void {
  ctx.fillStyle = INK.text;
  ctx.font = `${SCENE.font}px system-ui, sans-serif`;
  ctx.fillText(words.melted, SCENE.words, 74);
  ctx.font = "700 78px system-ui, sans-serif";
  ctx.fillText(words.share, SCENE.words, 160);
  const [top, high, wide] = [508, 40, 408];
  for (let i = 0; i < wide; i += 4) {
    ctx.fillStyle = cheese((i / wide) * CHEESE.most);
    ctx.fillRect(SCENE.words + i, top, 4, high);
  }
  ctx.fillStyle = INK.text;
  ctx.font = `${SCENE.font}px system-ui, sans-serif`;
  ctx.fillText(words.solid, SCENE.words, top - 18);
  ctx.fillText(words.liquid, SCENE.words + wide / CHEESE.most, top + high + 42);
}

/**
 * The oven from above, its feed on the right: the cheese pale where it is still solid, orange to brown where
 * it has melted, a mark on the rim of the plate that shows it turning, and between two melted spots a ruler.
 */
export function PlateView({
  oven,
  heat,
  taken,
  time,
  turning,
  melted,
  measured,
}: {
  oven: Oven;
  heat: HeatMap;
  taken: number[][];
  time: number;
  turning: boolean;
  melted: number;
  measured: { from: Spot; to: Spot; gap: Gap } | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const canvas = useRef<HTMLCanvasElement>(null);
  const small = useRef<HTMLCanvasElement | null>(null);
  const share = formatNumber(100 * melted, 0, locale);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    small.current ??= Object.assign(document.createElement("canvas"), { width: PIXELS, height: PIXELS });
    const turned = turning ? 2 * Math.PI * TURNS * time : 0;
    const scale = SCENE.box / Math.max(oven.width_cm, oven.depth_cm);
    const word = (key: string, o?: Record<string, string>) => t(`experiments.microwave.play.picture.${key}`, o);
    paintOven(ctx, oven, scale, word("waves"));
    paintCheese(small.current, taken, turned);
    paintPlate(ctx, small.current, heat.radius_m * 100 * scale, turned);
    if (measured) {
      const label = `${formatNumber(measured.gap.cm, 1, locale)} cm`;
      paintRuler(ctx, measured.from, measured.to, scale, label);
    }
    paintWords(ctx, {
      melted: word("melted"),
      share: word("share", { n: share }),
      solid: word("solid"),
      liquid: word("liquid"),
    });
  }, [oven, heat, taken, time, turning, share, measured, locale, t]);
  return (
    <canvas
      ref={canvas}
      width={SCENE.width}
      height={SCENE.height}
      role="img"
      aria-label={t("experiments.microwave.view_plate")}
      className={`object-contain ${VIEW_FRAME} ${STAGE.wide}`}
    />
  );
}

const BAND_HUE = 4;
const TURNED_HUE = 2;
const WAVE_HUE = 4;
const REFERENCE_HUE = 1;

/** The charts' frame, in their own units. */
const CHART = { width: 360, height: 200, left: 30, right: 350, top: 30, base: 160 };

/** The axes, a zero, the most, and their two names, as both charts have them. */
function Axes({ up, along, most, far }: { up: string; along: string; most: string; far: string }) {
  const { left, right, top, base } = CHART;
  return (
    <g>
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        <text x={4} y={14}>
          {up}
        </text>
        <text x={left - 4} y={top + 6} textAnchor="end">
          {most}
        </text>
        <text x={left - 4} y={base + 4} textAnchor="end">
          0
        </text>
        <text x={right} y={base + 14} textAnchor="end">
          {far}
        </text>
        <text x={(left + right) / 2} y={CHART.height - 6} textAnchor="middle">
          {along}
        </text>
      </g>
    </g>
  );
}

/**
 * The heat by the distance from the plate's middle: at rest a circle has places as hot and as cold as the
 * light band is high; on the turntable every bite of it gets the circle's mean, the line. Dashed: the plate's
 * mean, 1.
 */
export function RingsChart({ heat }: { heat: HeatMap }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.microwave.chart.${key}`);
  const { left, right, top, base } = CHART;
  const means = ringMeans(heat);
  const highs = heat.rings.map((ring) => Math.max(...ring));
  const lows = heat.rings.map((ring) => Math.min(...ring));
  const most = Math.max(2, Math.ceil(Math.max(...highs)));
  const x = (ring: number) => left + ((ring + 0.5) / RINGS) * (right - left);
  const y = (q: number) => base - (q / most) * (base - top);
  const point = (q: number, ring: number) => `${x(ring).toFixed(1)},${y(q).toFixed(1)}`;
  const band = [...highs.map(point), ...lows.map(point).reverse()].join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.microwave.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <polygon points={band} fill={hue(BAND_HUE)} fillOpacity={0.3} />
      <line x1={left} y1={y(1)} x2={right} y2={y(1)} stroke="currentColor" strokeDasharray="4 3" />
      <polyline points={means.map(point).join(" ")} fill="none" stroke={hue(TURNED_HUE)} strokeWidth={3} />
      <Axes
        up={c("axis_heat")}
        along={c("axis_r")}
        most={formatNumber(most, 0, locale)}
        far={`${formatNumber(heat.radius_m * 100, 1, locale)} cm`}
      />
      <g fontSize={11} className="fill-current">
        <rect x={206} y={5} width={14} height={10} fill={hue(BAND_HUE)} fillOpacity={0.3} />
        <text x={224} y={14}>
          {c("still")}
        </text>
        <line x1={206} y1={24} x2={220} y2={24} stroke={hue(TURNED_HUE)} strokeWidth={3} />
        <text x={224} y={28}>
          {c("turned")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's drawing in its own units: the box's walls, a row's height, the curve's height in it. */
const TRICK = { width: 360, left: 20, right: 236, first: 40, row: 52, swing: 30 };

/** One row: how the heat goes up and down from wall to wall, its hot places `gap` cm apart. */
function WaveRow({
  top,
  gap,
  wide,
  hue,
  label,
}: {
  top: number;
  gap: number;
  wide: number;
  hue: string;
  label: string;
}) {
  const span = TRICK.right - TRICK.left;
  const points = Array.from({ length: 217 }, (_, i) => {
    const heat = Math.cos((Math.PI * (i / 216) * wide) / gap) ** 2;
    return `${(TRICK.left + (i / 216) * span).toFixed(1)},${(top + TRICK.swing * (1 - heat)).toFixed(1)}`;
  });
  const foot = `${TRICK.right},${top + TRICK.swing} ${TRICK.left},${top + TRICK.swing}`;
  return (
    <g>
      <polygon points={`${points.join(" ")} ${foot}`} fill={hue} fillOpacity={0.3} />
      <polyline points={points.join(" ")} fill="none" stroke={hue} strokeWidth={2} />
      <text x={TRICK.right + 12} y={top + 20} fontSize={12} className="fill-current">
        {label}
      </text>
    </g>
  );
}

/**
 * Why the spots lie further apart than half a wavelength: on top, how far apart the hot places would lie if the
 * wave ran straight from wall to wall; below, those of the waves that fit this oven with their half waves
 * across, the walls drawn as thick lines. They run slantwise, so across the oven they are stretched.
 */
export function TrickView({ oven }: { oven: Oven }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const half = wavelengthCm(oven.ghz) / 2;
  const most = Math.floor(oven.width_cm / half);
  const fitting = [most, most - 1, most - 2].filter((m) => m > 0);
  const height = TRICK.first + TRICK.row * (fitting.length + 1) + 4;
  const cm = (v: number) => `${formatNumber(v, 1, locale)} cm`;
  const wall = { y1: 24, y2: height - 8, stroke: "currentColor", strokeWidth: 5 };
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${height}`}
      role="img"
      aria-label={t("experiments.microwave.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={TRICK.left - 6} y={15} fontSize={12} className="fill-current">
        {`${t("experiments.microwave.trick.oven")} ${cm(oven.width_cm)}`}
      </text>
      <WaveRow
        top={TRICK.first}
        gap={half}
        wide={oven.width_cm}
        hue={hue(REFERENCE_HUE)}
        label={`${t("experiments.microwave.trick.straight")} ${cm(half)}`}
      />
      {fitting.map((m, i) => (
        <WaveRow
          key={m}
          top={TRICK.first + TRICK.row * (i + 1)}
          gap={oven.width_cm / m}
          wide={oven.width_cm}
          hue={hue(WAVE_HUE)}
          label={`m = ${m}: ${cm(oven.width_cm / m)}`}
        />
      ))}
      <line x1={TRICK.left - 2} x2={TRICK.left - 2} {...wall} />
      <line x1={TRICK.right + 2} x2={TRICK.right + 2} {...wall} />
    </svg>
  );
}

const FOODS: readonly { food: Food; hue: number }[] = [
  { food: "ice", hue: 1 },
  { food: "water", hue: 2 },
  { food: "potato", hue: 4 },
];
/** The depth chart goes so deep, cm. */
const DEEP_CM = 5;

/** How much of the waves' power is still there, the deeper the less, in ice, water and a raw potato. */
export function DepthView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const d = (key: string) => t(`experiments.microwave.depth.${key}`);
  const { left, right, top, base } = CHART;
  const lines = useMemo(
    () =>
      FOODS.map(({ food }) =>
        Array.from({ length: 61 }, (_, i) => {
          const y = base - powerLeft(food, (i / 60) * DEEP_CM) * (base - top);
          return `${(left + (i / 60) * (right - left)).toFixed(1)},${y.toFixed(1)}`;
        }).join(" "),
      ),
    [left, right, top, base],
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.microwave.view_depth")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {lines.map((points, i) => (
        <polyline key={FOODS[i].food} points={points} fill="none" stroke={hue(FOODS[i].hue)} strokeWidth={2.5} />
      ))}
      <Axes
        up={d("axis_power")}
        along={d("axis_depth")}
        most={formatNumber(1, 0, locale)}
        far={`${formatNumber(DEEP_CM, 0, locale)} cm`}
      />
      {FOODS.map(({ food, hue: h }, i) => (
        <g key={food} fontSize={11}>
          <line x1={150} y1={52 + 17 * i} x2={166} y2={52 + 17 * i} stroke={hue(h)} strokeWidth={2.5} />
          <text x={172} y={56 + 17 * i} className="fill-current">
            {`${d(food)}: ${formatNumber(DEPTHS_CM[food], food === "ice" ? 0 : 1, locale)} cm`}
          </text>
        </g>
      ))}
    </svg>
  );
}
