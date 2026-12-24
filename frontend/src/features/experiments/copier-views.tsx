/**
 * The drawings of the page "Pictures made of dust": `SceneView`, `DischargeChart`, `TrickView`.
 *
 * Apart from `copier-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `copier-sections.tsx` the text below it, and this file the drawings. Every tone's voltage and
 * dust is the port's (`simulate/copier.ts`).
 */

import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BLACK,
  DARK_GREY,
  LIGHT_GREY,
  MOST_CHARGE_V,
  patch,
  potentialV,
  type CopierFigures,
  type Machine,
} from "./simulate/copier";
import { STAGE, VIEW_FRAME } from "./stage";

/** The originals: a house in four tones, eight steps of grey, a ball shaded smoothly. */
export type Picture = "house" | "steps" | "ball";

/** How long the light, and then the dust, takes to cross the picture, s. */
const SWEEP_S = 3;
/** A copy from its first light to its last grain, s. */
export const COPY_S = 2 * SWEEP_S;

const CHARGE_HUE = 2;
const LIGHT_HUE = 3;
/** Paper and ink have their colours by day and by night. */
const PAPER = "#ffffff";
const INK = "#16181d";

/** The scene: three square pictures side by side, each of 66 by 66 cells of two units. */
const SCENE = { width: 440, height: 198, top: 28, x: [8, 154, 300] } as const;
const CELLS = 66;
const CELL = 2;
const SIDE_LONG = CELLS * CELL;
/** The tones a picture is drawn in, white the last: the page's four are among them exactly. */
const LEVELS = 40;

/** How much of the white paper's light the house throws back at (u, v), both from 0 to 1. */
function houseAt(u: number, v: number): number {
  if (Math.hypot(u - 0.82, v - 0.2) < 0.11) return LIGHT_GREY;
  if (v >= 0.9 && v < 0.93) return BLACK;
  if (v >= 0.16 && v < 0.46 && Math.abs(u - 0.42) < v - 0.14) return BLACK;
  if (u < 0.18 || u > 0.66 || v < 0.46 || v >= 0.9) return 1;
  if (u > 0.36 && u < 0.48 && v > 0.66) return BLACK;
  if (v > 0.53 && v < 0.65 && ((u > 0.24 && u < 0.34) || (u > 0.5 && u < 0.6))) return 1;
  return DARK_GREY;
}

const stepsAt = (u: number): number => BLACK + ((1 - BLACK) * Math.min(7, Math.floor(8 * u))) / 7;

function ballAt(u: number, v: number): number {
  const [x, y] = [(u - 0.5) / 0.42, (v - 0.5) / 0.42];
  const flat = x * x + y * y;
  if (flat > 1) return 1;
  return BLACK + (1 - BLACK) * Math.max(0, -0.45 * x - 0.55 * y + 0.7 * Math.sqrt(1 - flat));
}

function toneAt(picture: Picture, u: number, v: number): number {
  if (picture === "steps") return stepsAt(u);
  return picture === "ball" ? ballAt(u, v) : houseAt(u, v);
}

/** A picture's tones, cell by cell, as steps from 0 to `LEVELS`. */
const levelsOf = (picture: Picture): number[] =>
  Array.from({ length: CELLS * CELLS }, (_, k) =>
    Math.round(LEVELS * toneAt(picture, ((k % CELLS) + 0.5) / CELLS, (Math.floor(k / CELLS) + 0.5) / CELLS)),
  );

/** Every tone's cells as one path, neighbours in a row joined. */
function pathsOf(levels: number[]): [level: number, path: string][] {
  const paths = new Map<number, string>();
  for (let row = 0; row < CELLS; row++) {
    let from = 0;
    for (let at = 1; at <= CELLS; at++) {
      const level = levels[row * CELLS + from];
      if (at < CELLS && levels[row * CELLS + at] === level) continue;
      const bar = `M${from * CELL} ${row * CELL}h${(at - from) * CELL}v${CELL}h${(from - at) * CELL}z`;
      paths.set(level, (paths.get(level) ?? "") + bar);
      from = at;
    }
  }
  return [...paths];
}

/** Where chance would let a grain fall first: a number from 0 to 1 for every cell, always the same (Mulberry32). */
const LUCK: number[] = (() => {
  let state = 1938;
  return Array.from({ length: CELLS * CELLS }, () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  });
})();

/** The dust as one path: in each tone the share of cells the port covers. */
function dustOf(levels: number[], machine: Machine): string {
  const covered = Array.from({ length: LEVELS + 1 }, (_, level) => patch(machine, level / LEVELS).covered);
  return levels
    .map((level, k) =>
      LUCK[k] < covered[level]
        ? `M${(k % CELLS) * CELL} ${Math.floor(k / CELLS) * CELL}h${CELL}v${CELL}h-${CELL}z`
        : "",
    )
    .join("");
}

/** A tone as the eye has it on the screen: sRGB's curve, near enough a power of 2.2. */
const greyOf = (tone: number) => {
  const part = Math.round(255 * tone ** (1 / 2.2));
  return `rgb(${part},${part},${part})`;
};

/** The original on white paper, and the drum's charge after the light; each tone one path. */
const Tones = memo(function Tones({
  paths,
  machine,
  hue,
}: {
  paths: [level: number, path: string][];
  machine: Machine | null;
  hue: string;
}) {
  return (
    <>
      {paths.map(([level, path]) =>
        machine ? (
          <path
            key={level}
            d={path}
            fill={hue}
            fillOpacity={patch(machine, level / LEVELS).potential_v / MOST_CHARGE_V}
          />
        ) : (
          <path key={level} d={path} fill={greyOf(level / LEVELS)} />
        ),
      )}
    </>
  );
});

/** The scale under the drum: from no charge to the most. */
function ChargeScale({ hue }: { hue: string }) {
  const locale = useLocale();
  const [x, y] = [SCENE.x[1], SCENE.top + SIDE_LONG + 8];
  return (
    <g fontSize={11} fill="currentColor">
      <defs>
        <linearGradient id="copier-scale">
          <stop offset="0" stopColor={hue} stopOpacity={0} />
          <stop offset="1" stopColor={hue} />
        </linearGradient>
      </defs>
      <rect
        x={x}
        y={y}
        width={SIDE_LONG}
        height={8}
        fill="url(#copier-scale)"
        stroke="currentColor"
        strokeWidth={0.6}
      />
      <text x={x} y={y + 21}>
        0 V
      </text>
      <text x={x + SIDE_LONG} y={y + 21} textAnchor="end">
        {`${formatNumber(MOST_CHARGE_V, 0, locale)} V`}
      </text>
    </g>
  );
}

/**
 * A copy in the making, `clock` seconds after the light set out: the original with the bar of light on its way down,
 * the drum, whose charge goes behind the bar, and the paper, on which the dust arrives afterwards.
 */
export function SceneView({ machine, picture, clock }: { machine: Machine; picture: Picture; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const levels = useMemo(() => levelsOf(picture), [picture]);
  const paths = useMemo(() => pathsOf(levels), [levels]);
  const dust = useMemo(() => dustOf(levels, machine), [levels, machine]);
  const lit = SIDE_LONG * Math.min(1, clock / SWEEP_S);
  const dusted = SIDE_LONG * Math.min(1, Math.max(0, clock / SWEEP_S - 1));
  const titles = ["original", "drum", "copy"].map((key) => t(`experiments.copier.scene.${key}`));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.copier.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="copier-lit">
          <rect width={SIDE_LONG} height={lit} />
        </clipPath>
        <clipPath id="copier-dusted">
          <rect width={SIDE_LONG} height={dusted} />
        </clipPath>
      </defs>
      {titles.map((title, k) => (
        <text key={title} x={SCENE.x[k] + SIDE_LONG / 2} y={18} fontSize={13} textAnchor="middle" fill="currentColor">
          {title}
        </text>
      ))}
      <g transform={`translate(${SCENE.x[0]} ${SCENE.top})`}>
        <Tones paths={paths} machine={null} hue="" />
        {lit > 0 && lit < SIDE_LONG && (
          <line x1={-4} y1={lit} x2={SIDE_LONG + 4} y2={lit} stroke={hue(LIGHT_HUE)} strokeWidth={5} />
        )}
      </g>
      <g transform={`translate(${SCENE.x[1]} ${SCENE.top})`} shapeRendering="crispEdges">
        <g clipPath="url(#copier-lit)">
          <Tones paths={paths} machine={machine} hue={hue(CHARGE_HUE)} />
        </g>
        <rect
          y={lit}
          width={SIDE_LONG}
          height={SIDE_LONG - lit}
          fill={hue(CHARGE_HUE)}
          fillOpacity={machine.charge_v / MOST_CHARGE_V}
        />
      </g>
      <g transform={`translate(${SCENE.x[2]} ${SCENE.top})`}>
        <rect width={SIDE_LONG} height={SIDE_LONG} fill={PAPER} />
        <path d={dust} fill={INK} clipPath="url(#copier-dusted)" />
      </g>
      {SCENE.x.map((x) => (
        <rect
          key={x}
          x={x}
          y={SCENE.top}
          width={SIDE_LONG}
          height={SIDE_LONG}
          fill="none"
          stroke="currentColor"
          strokeWidth={0.8}
        />
      ))}
      <ChargeScale hue={hue(CHARGE_HUE)} />
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 176, left: 34, right: 308, base: 146, top: 26 } as const;

/** How far over its point the light grey's name stands. */
const PALE_RISE = -18;

/** Where the bias's words stand: under its line at the left while the curve is still above it there, or over it at the
 *  right, clear of the bright tones' names, the light grey's standing at the height `pale`. */
function biasWords(line: number, cleanAt: number, pale: number) {
  const left = cleanAt > 0.45;
  if (!left) {
    const y = Math.min(line - 5, CHART.base - 34);
    return { x: CHART.right, y: Math.abs(y - pale) < 11 ? pale - 11 : y, anchor: "end" as const };
  }
  return { x: CHART.left + 5, y: line < CHART.base - 14 ? line + 10 : line - 4, anchor: "start" as const };
}

/**
 * The drum's voltage over the light: the curve down which the charge goes, the four tones of the original on it, and
 * the bias, above which (tinted) dust is taken up.
 */
export function DischargeChart({ machine, shown }: { machine: Machine; shown: CopierFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.copier.chart.${key}`);
  const span = Math.max(1.1 * machine.light_mj, 1.15 * shown.clear_mj, 2);
  const x = (light: number) => CHART.left + (light / span) * (CHART.right - CHART.left);
  const y = (volts: number) => CHART.base - (volts / MOST_CHARGE_V) * (CHART.base - CHART.top);
  const points = Array.from({ length: 121 }, (_, i) => (i * span) / 120)
    .map((light) => `${x(light).toFixed(1)},${y(potentialV(machine, light)).toFixed(1)}`)
    .join(" ");
  const bias = y(machine.bias_v);
  const words = biasWords(bias, shown.clean_mj / span, y(shown.pale.potential_v) + PALE_RISE);
  // With little light the four stand close together: then only those are named that have the room.
  const wide = machine.light_mj / span;
  const tones = [
    { key: "black", at: shown.black, named: true, dx: 7, dy: -5, anchor: "start" as const },
    { key: "dark", at: shown.dark, named: wide > 0.7, dx: 7, dy: -5, anchor: "start" as const },
    { key: "pale", at: shown.pale, named: wide > 0.7, dx: 0, dy: PALE_RISE, anchor: "start" as const },
    { key: "white", at: shown.white, named: wide > 0.3, dx: 0, dy: -8, anchor: "middle" as const },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.copier.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        y={CHART.top}
        width={CHART.right - CHART.left}
        height={bias - CHART.top}
        fill="currentColor"
        fillOpacity={0.09}
      />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={bias} x2={CHART.right} y2={bias} stroke="currentColor" strokeDasharray="4 3" />
      <polyline points={points} fill="none" stroke={hue(CHARGE_HUE)} strokeWidth={2} />
      {tones.map(({ key, at, named, dx, dy, anchor }) => (
        <g key={key}>
          <circle cx={x(at.light_mj)} cy={y(at.potential_v)} r={4} fill={hue(CHARGE_HUE)} />
          {named && (
            <text
              x={x(at.light_mj) + dx}
              y={y(at.potential_v) + dy}
              fontSize={9}
              textAnchor={anchor}
              className="fill-current"
            >
              {c(key)}
            </text>
          )}
        </g>
      ))}
      <g fontSize={9} className="fill-current">
        <text x={CHART.right - 4} y={CHART.top + 11} textAnchor="end">
          {c("dust")}
        </text>
        <text x={words.x} y={words.y} textAnchor={words.anchor}>
          {`${c("bias")} ${formatNumber(machine.bias_v, 0, locale)} V`}
        </text>
        <text x={CHART.left - 4} y={CHART.top + 4} textAnchor="end">
          {formatNumber(MOST_CHARGE_V, 0, locale)}
        </text>
        <text x={CHART.left - 4} y={CHART.base} textAnchor="end">
          0
        </text>
        <text x={4} y={11}>
          {c("axis")}
        </text>
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {`${c("foot")} ${formatNumber(span, 1, locale)} mJ/m²`}
        </text>
      </g>
    </svg>
  );
}

/** The cut through the drum in its own units: the layer's surface and floor, the metal's floor, the dark half's end. */
const CUT = {
  width: 320,
  height: 176,
  left: 14,
  right: 306,
  surface: 106,
  floor: 130,
  metal: 144,
  middle: 160,
} as const;

/** A row of signs of charge as one path: minus, or plus with its upright. */
const signs = (from: number, to: number, y: number, plus: boolean) =>
  Array.from({ length: Math.floor((to - from) / 14) + 1 }, (_, k) => from + 14 * k)
    .map((x) => `M${x - 3} ${y}h6${plus ? `M${x} ${y - 3}v6` : ""}`)
    .join("");

/** A cut through the drum: in the dark half the charge still sits on the layer and holds grains of the other sign, in
 *  the lit half it has gone, and nothing holds dust. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.copier.trick.${key}`);
  const grains = [
    ...Array.from({ length: 9 }, (_, k) => [27 + 14.5 * k, CUT.surface - 8]),
    ...Array.from({ length: 8 }, (_, k) => [34 + 14.5 * k, CUT.surface - 20.5]),
  ];
  return (
    <svg
      viewBox={`0 0 ${CUT.width} ${CUT.height}`}
      role="img"
      aria-label={t("experiments.copier.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="copier-ray" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={4} markerHeight={4} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(LIGHT_HUE)} />
        </marker>
      </defs>
      <g fontSize={11} className="fill-current" textAnchor="middle">
        <text x={(CUT.left + CUT.middle) / 2} y={16}>
          {c("dark")}
        </text>
        <text x={(CUT.middle + CUT.right) / 2} y={16}>
          {c("lit")}
        </text>
      </g>
      {[180, 208, 236, 264, 292].map((x) => (
        <line
          key={x}
          x1={x}
          y1={28}
          x2={x}
          y2={CUT.surface - 3}
          stroke={hue(LIGHT_HUE)}
          strokeWidth={2}
          markerEnd="url(#copier-ray)"
        />
      ))}
      <rect
        x={CUT.left}
        y={CUT.surface}
        width={CUT.right - CUT.left}
        height={CUT.floor - CUT.surface}
        fill={hue(CHARGE_HUE)}
        fillOpacity={0.18}
        stroke={hue(CHARGE_HUE)}
      />
      <rect
        x={CUT.left}
        y={CUT.floor}
        width={CUT.right - CUT.left}
        height={CUT.metal - CUT.floor}
        fill="currentColor"
        fillOpacity={0.3}
        stroke="currentColor"
      />
      <path d={signs(24, 150, CUT.surface + 6, false)} stroke={hue(CHARGE_HUE)} strokeWidth={1.8} />
      <path d={signs(24, 150, CUT.floor + 7, true)} stroke="currentColor" strokeWidth={1.6} />
      {grains.map(([x, y]) => (
        <circle key={`${x} ${y}`} cx={x} cy={y} r={6.5} fill={INK} stroke="currentColor" strokeWidth={0.8} />
      ))}
      <path d={grains.map(([x, y]) => `M${x - 3} ${y}h6M${x} ${y - 3}v6`).join("")} stroke={PAPER} strokeWidth={1.2} />
      <rect x={CUT.left} y={157} width={10} height={10} fill={hue(CHARGE_HUE)} fillOpacity={0.4} />
      <rect x={CUT.middle + 12} y={157} width={10} height={10} fill="currentColor" fillOpacity={0.4} />
      <g fontSize={10} className="fill-current">
        <text x={CUT.left + 15} y={166}>
          {c("layer")}
        </text>
        <text x={CUT.middle + 27} y={166}>
          {c("metal")}
        </text>
      </g>
    </svg>
  );
}
