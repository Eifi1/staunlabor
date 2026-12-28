/**
 * The drawings of the bubble that turns black: `BubbleView` (the bubble on its plate), `ThicknessChart` (every thickness's colour and
 * brightness) and `WavesView` (the two waves a black film sends back, and what they would do if both were turned over).
 *
 * Apart from `bubblecolours-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `bubblecolours-sections.tsx` the text below it, and this file the drawings. Every colour is the port's (`simulate/bubblecolours.ts`).
 */

import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BLACK_NM,
  GREEN_NM,
  INDEX,
  THICKEST_NM,
  brightness,
  colour,
  insideCos,
  thicknessNm,
} from "./simulate/bubblecolours";
import type { Bubble, BubbleFigures } from "./simulate/bubblecolours";
import { css, onScreen, type Rgb } from "./simulate/colour";
import { STAGE, VIEW_FRAME } from "./stage";

/** The picture in pixels: its size, the bubble's radius and the middle of its foot. */
const PICTURE = { width: 400, height: 330, radius: 155, x: 200, y: 168 } as const;
/** The dark ground and the plate, linear light: a film's colours show against the dark only. The same in both themes, as the sky is. */
const GROUND: Rgb = [0.004, 0.005, 0.008];
const PLATE: Rgb = [0.016, 0.019, 0.026];
const PLATE_RADIUS = 1.22;

/** The table of colours: by the light's slant, and by the film's thickness along the light, finely where the bands are strong. */
const SLANTS = 16;
const FINE = { step: 4, count: 300 } as const;
const COARSE = { step: 20, count: 140 } as const;
const ENTRIES = FINE.count + COARSE.count + 1;

let table: Float32Array | null = null;

/** Every colour a film can have, worked out once for the visit: they hang on neither time nor the way one looks. */
function colours(): Float32Array {
  if (table) return table;
  const built = new Float32Array((SLANTS + 1) * ENTRIES * 3);
  for (let i = 0; i <= SLANTS; i += 1) {
    const slant = i / SLANTS;
    for (let k = 0; k < ENTRIES; k += 1) {
      const along = k <= FINE.count ? k * FINE.step : FINE.count * FINE.step + (k - FINE.count) * COARSE.step;
      built.set(colour(along / insideCos(slant), slant), 3 * (i * ENTRIES + k));
    }
  }
  table = built;
  return built;
}

/** The table read between its entries. */
function lookedUp(values: Float32Array, thickNm: number, slant: number, channel: number): number {
  const along = thickNm * insideCos(slant);
  const edge = FINE.count * FINE.step;
  const at = along <= edge ? along / FINE.step : FINE.count + (along - edge) / COARSE.step;
  const k = Math.min(ENTRIES - 2, Math.floor(at));
  const i = Math.min(SLANTS - 1, Math.floor(slant * SLANTS));
  const [f, g] = [at - k, slant * SLANTS - i];
  const entry = (row: number, column: number) => values[3 * (row * ENTRIES + column) + channel];
  const near = entry(i, k) + f * (entry(i, k + 1) - entry(i, k));
  const far = entry(i + 1, k) + f * (entry(i + 1, k + 1) - entry(i + 1, k));
  return near + g * (far - near);
}

/** How finely a picture tells heights and slants apart, and the two places that are not the film, counted after those. */
const HEIGHTS = 500;
const LEVELS = 40;
const FILM = (LEVELS + 1) * (HEIGHTS + 1);

/**
 * What each pixel shows, for one way of looking: the near wall's height and slant as one number, or the plate or the ground.
 * It does not hang on the time, so a frame of the run only looks up inks.
 */
function geometry(viewDeg: number): Uint16Array {
  const [sin, cos] = [Math.sin((viewDeg * Math.PI) / 180), Math.cos((viewDeg * Math.PI) / 180)];
  const { width, height, radius } = PICTURE;
  return Uint16Array.from({ length: width * height }, (_, k) => {
    const x = ((k % width) + 0.5 - PICTURE.x) / radius;
    const up = (PICTURE.y - Math.floor(k / width) - 0.5) / radius;
    const flat = x * x + up * up;
    if (flat < 1) {
      // The light goes back towards the eye, so it met the film at the same slant as the eye looks on it.
      const towards = Math.sqrt(1 - flat);
      const place = up * cos + towards * sin;
      if (place >= 0) return Math.round(LEVELS * towards) * (HEIGHTS + 1) + Math.round(HEIGHTS * Math.min(1, place));
    }
    const back = sin > 0.01 ? up / sin : Infinity;
    return x * x + back * back < PLATE_RADIUS ** 2 ? FILM : FILM + 1;
  });
}

const bytes = (rgb: Rgb) => onScreen(rgb).map((c) => Math.round(c * 255));

/** The inks of one moment: red, green and blue for every number `geometry` gives. */
function inksAt(timeS: number): Uint8ClampedArray {
  const values = colours();
  const inks = new Uint8ClampedArray(3 * (FILM + 2));
  for (let k = 0; k <= HEIGHTS; k += 1) {
    const film = thicknessNm(timeS, k / HEIGHTS);
    for (let i = 0; i <= LEVELS; i += 1) {
      const [r, g, b] = GROUND.map((dark, c) => dark + Math.max(0, lookedUp(values, film, i / LEVELS, c)));
      inks.set(bytes([r, g, b]), 3 * (i * (HEIGHTS + 1) + k));
    }
  }
  inks.set(bytes(PLATE), 3 * FILM);
  inks.set(bytes(GROUND), 3 * (FILM + 1));
  return inks;
}

/** The spot looked at, on the wall towards the reader: a light ring in a dark one. */
function drawSpot(ctx: CanvasRenderingContext2D, spot: number, viewDeg: number) {
  const view = (viewDeg * Math.PI) / 180;
  const up = spot * Math.cos(view) - Math.sqrt(1 - spot * spot) * Math.sin(view);
  for (const [width, ink] of [
    [6, "#000000"],
    [2.5, "#ffffff"],
  ] as const) {
    ctx.lineWidth = width;
    ctx.strokeStyle = ink;
    ctx.beginPath();
    ctx.arc(PICTURE.x, PICTURE.y - PICTURE.radius * up, 9, 0, 2 * Math.PI);
    ctx.stroke();
  }
}

/** The half bubble on its wet plate, against the dark, under a sky white all over: its near wall alone. */
export function BubbleView({ bubble, spot = true }: { bubble: Bubble; spot?: boolean }) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const { time_s: timeS, view_deg: viewDeg, spot: place } = bubble;
  const where = useMemo(() => geometry(viewDeg), [viewDeg]);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    const image = ctx.createImageData(PICTURE.width, PICTURE.height);
    const inks = inksAt(timeS);
    where.forEach((ink, k) => {
      image.data[4 * k] = inks[3 * ink];
      image.data[4 * k + 1] = inks[3 * ink + 1];
      image.data[4 * k + 2] = inks[3 * ink + 2];
      image.data[4 * k + 3] = 255;
    });
    ctx.putImageData(image, 0, 0);
    if (spot) drawSpot(ctx, place, viewDeg);
  }, [timeS, viewDeg, place, where, spot]);
  return (
    <canvas
      ref={canvas}
      width={PICTURE.width}
      height={PICTURE.height}
      role="img"
      aria-label={t("experiments.bubblecolours.view_bubble")}
      className={`aspect-[40/33] object-contain ${VIEW_FRAME} ${STAGE.wide}`}
    />
  );
}

/** The thicknesses drawn as colours: naught to 600 nm, one bar for every 4 nm. */
const LADDER = { most: 600, step: 4 } as const;
const BARS = Array.from({ length: LADDER.most / LADDER.step }, (_, k) => k * LADDER.step);

/** A strip of the colours by thickness, `x` to `x + width`. */
function Strip({
  x,
  y,
  width,
  height,
  bothTurned = false,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  bothTurned?: boolean;
}) {
  const inks = useMemo(
    () => BARS.map((nm) => css(onScreen(colour(nm + LADDER.step / 2, 1, bothTurned)))),
    [bothTurned],
  );
  const bar = width / BARS.length;
  return (
    <g>
      {BARS.map((nm, k) => (
        // A little wider than its place, or hairlines show between the bars.
        <rect
          key={nm}
          x={x + k * bar}
          y={y}
          width={bar + (k < BARS.length - 1 ? 0.6 : 0)}
          height={height}
          fill={inks[k]}
        />
      ))}
      <rect x={x} y={y} width={width} height={height} fill="none" stroke="currentColor" />
    </g>
  );
}

const CHART = { width: 360, height: 214, left: 40, right: 346, top: 32, base: 132, strip: 140, stripH: 28 } as const;

/** The film's colour by its thickness and, above it, how bright it is; the spot looked at marked. */
export function ThicknessChart({ shown }: { shown: BubbleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.bubblecolours.chart.${key}`);
  const x = (nm: number) => CHART.left + ((CHART.right - CHART.left) * nm) / LADDER.most;
  const y = (bright: number) => CHART.base - (CHART.base - CHART.top) * bright;
  const curve = useMemo(() => [...BARS, LADDER.most].map((nm) => [nm, brightness(nm)] as const), []);
  const off = shown.thick_nm > LADDER.most;
  const at = x(Math.min(shown.thick_nm, LADDER.most));
  const most = shown.thick_nm >= THICKEST_NM ? "≥ " : "";
  const foot = CHART.strip + CHART.stripH;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bubblecolours.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            x2={CHART.right}
            y1={y(share)}
            y2={y(share)}
            stroke="currentColor"
            strokeOpacity={0.25}
          />
          <text x={CHART.left - 5} y={y(share) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * share, 0, locale)}`}
          </text>
        </g>
      ))}
      <line x1={x(BLACK_NM)} x2={x(BLACK_NM)} y1={CHART.top} y2={foot} stroke="currentColor" strokeDasharray="4 3" />
      <polyline
        points={curve.map(([nm, bright]) => `${x(nm).toFixed(1)},${y(bright).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2}
      />
      <Strip x={CHART.left} y={CHART.strip} width={CHART.right - CHART.left} height={CHART.stripH} />
      <line x1={at} x2={at} y1={CHART.top - 8} y2={foot} stroke={hue(4)} strokeWidth={2} />
      <text
        x={Math.min(CHART.right - 34, Math.max(CHART.left + 22, at))}
        y={16}
        fontSize={12}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {`${most}${formatNumber(shown.thick_nm, 0, locale)}\u00a0nm${off ? " →" : ""}`}
      </text>
      {[0, 100, 200, 300, 400, 500, 600].map((nm) => (
        <text key={nm} x={x(nm)} y={foot + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {nm}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 9}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {c("thickness")}
      </text>
    </svg>
  );
}

const WAVES = {
  width: 360,
  height: 246,
  first: 74,
  panel: 134,
  gap: 12,
  rows: [52, 104, 158],
  swing: 14,
  strip: 198,
} as const;
/** The film of the two waves: the black film. */
const WAVES_NM = 4;

/** One case of the two waves: the front one always turned over, the back one only where `bothTurned`. */
function WavePanel({ x, title, bothTurned }: { x: number; title: string; bothTurned: boolean }) {
  const hue = useChartHue();
  // How far the wave from the back lags behind the other: the way there and back in the film.
  const lag = (4 * Math.PI * INDEX * WAVES_NM) / GREEN_NM;
  const front = (at: number) => -Math.sin(at);
  const back = (at: number) => (bothTurned ? -1 : 1) * Math.sin(at - lag);
  const waves = [front, back, (at: number) => front(at) + back(at)];
  return (
    <g>
      <text
        x={x + WAVES.panel / 2}
        y={20}
        fontSize={11.5}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {title}
      </text>
      {waves.map((wave, row) => (
        <g key={row}>
          <line
            x1={x}
            x2={x + WAVES.panel}
            y1={WAVES.rows[row]}
            y2={WAVES.rows[row]}
            stroke="currentColor"
            strokeOpacity={0.3}
          />
          <polyline
            points={Array.from({ length: 81 }, (_, k) => {
              const down = WAVES.rows[row] - WAVES.swing * wave((k / 80) * 4 * Math.PI);
              return `${(x + (k / 80) * WAVES.panel).toFixed(1)},${down.toFixed(1)}`;
            }).join(" ")}
            fill="none"
            stroke={hue([0, 2, 4][row])}
            strokeWidth={2}
          />
        </g>
      ))}
      <Strip x={x} y={WAVES.strip} width={WAVES.panel} height={20} bothTurned={bothTurned} />
      <text x={x} y={WAVES.height - 11} fontSize={11} className="fill-current">
        0
      </text>
      <text x={x + WAVES.panel} y={WAVES.height - 11} fontSize={11} textAnchor="end" className="fill-current">
        {`${LADDER.most}\u00a0nm`}
      </text>
    </g>
  );
}

/** The wave from the front and the one from the back of a black film, and both together: as it is, and if both were turned over. */
export function WavesView() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.bubblecolours.waves.${key}`);
  return (
    <svg
      viewBox={`0 0 ${WAVES.width} ${WAVES.height}`}
      role="img"
      aria-label={t("experiments.bubblecolours.view_waves")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {["front", "back", "sum"].map((key, row) => (
        <text key={key} x={8} y={WAVES.rows[row] + 4} fontSize={11} className="fill-current">
          {w(key)}
        </text>
      ))}
      <text x={8} y={WAVES.strip + 14} fontSize={11} className="fill-current">
        {w("colours")}
      </text>
      <WavePanel x={WAVES.first} title={w("one")} bothTurned={false} />
      <WavePanel x={WAVES.first + WAVES.panel + WAVES.gap} title={w("both")} bothTurned />
    </svg>
  );
}
