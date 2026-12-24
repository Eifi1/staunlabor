/**
 * The drawings of the twinkling star's page: `SkyView`, `LightChart`, `SizeChart`.
 *
 * Apart from `twinkle-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `twinkle-sections.tsx` the text below it, and this file the drawings.
 * Every width, brightness and fluctuation is the port's (`simulate/twinkle.ts`).
 */

import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ARCSEC,
  SIZES_ARCSEC,
  STAR_ARCSEC,
  WIND_M_S,
  ground,
  index,
  seen,
  type Setup,
  type TwinkleFigures,
  type Wave,
} from "./simulate/twinkle";
import { STAGE, VIEW_FRAME } from "./stage";

const STAR_HUE = 4;
const DISC_HUE = 2;

/** Discs worth a look, their width in arcseconds: a very wide star, Mars at its farthest, Jupiter in the middle of
 *  its range, Venus at its nearest. */
export const BODIES = [
  { key: "betelgeuse", size: 0.055 },
  { key: "mars", size: 3.5 },
  { key: "jupiter", size: 40 },
  { key: "venus", size: 66 },
] as const;

/** Arcseconds, a fluctuation in per cent and a width in centimetres, in the digits they need. */
export const sizeDigits = (arcsec: number) => (arcsec < 0.1 ? 3 : arcsec < 1 ? 2 : 1);
export const percentDigits = (share: number) => (share < 0.095 ? 1 : 0);
export const widthDigits = (metres: number) => (metres < 0.001 ? 3 : metres < 0.1 ? 1 : 0);

/** The scene in its own units: two lanes, a hundred units a metre across, the heights of what stands in them. */
const SCENE = { width: 570, height: 330, sharp: 2, perM: 100, light: 54, sky: 78, layer: 126, ground: 208 } as const;
const LANES = [145, 425] as const;
/** The ground seen from above: 2.5 m by 0.8 m in cells of 2.5 cm, a third of a patch: finer ones cost a phone its frames. */
const FIELD = { columns: 100, rows: 32, cell: 0.025 } as const;
const FIELD_W = FIELD.columns * FIELD.cell * SCENE.perM;
const FIELD_H = FIELD.rows * FIELD.cell * SCENE.perM;
/** The night's colours, the same in light and dark: it is night in the drawing. */
const NIGHT = { sky: "#0b1020", ink: "#e8ecf5", star: "#fff6dc", eye: "#ff8a3d" } as const;
const DARK = [14, 18, 34] as const;
const BRIGHT = [255, 246, 220] as const;

/** The light on the ground as pixels: black for none, full at twice the mean. */
function paintField(small: HTMLCanvasElement, light: readonly number[]): void {
  const ctx = small.getContext("2d");
  if (!ctx) return;
  const image = ctx.createImageData(FIELD.columns, FIELD.rows);
  light.forEach((value, i) => {
    const share = Math.min(1, value / 2);
    for (let c = 0; c < 3; c += 1) image.data[4 * i + c] = DARK[c] + share * (BRIGHT[c] - DARK[c]);
    image.data[4 * i + 3] = 255;
  });
  ctx.putImageData(image, 0, 0);
}

interface Lane {
  x: number;
  title: string;
  words: string;
  /** The disc's own width (″), its width in the layer, the opening and a patch (m), the brightness now. */
  size: number;
  width_m: number;
  aperture_m: number;
  patch_m: number;
  bright: number;
}

/** The way the light takes from the layer into the opening, and on up faintly, as wide as it is. */
function paintBeam(ctx: CanvasRenderingContext2D, lane: Lane): void {
  const low = Math.max(1, (lane.aperture_m / 2) * SCENE.perM);
  const high = low + (lane.width_m / 2) * SCENE.perM;
  const top = low + ((high - low) * (SCENE.ground - SCENE.sky)) / (SCENE.ground - SCENE.layer);
  const strip = (y0: number, half0: number, y1: number, half1: number, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(lane.x - half0, y0);
    ctx.lineTo(lane.x + half0, y0);
    ctx.lineTo(lane.x + half1, y1);
    ctx.lineTo(lane.x - half1, y1);
    ctx.fill();
  };
  ctx.fillStyle = NIGHT.star;
  strip(SCENE.ground, low, SCENE.layer, high, 0.4);
  strip(SCENE.layer, high, SCENE.sky, top, 0.14);
  ctx.globalAlpha = 1;
}

/** The layer: patches of air as wide as the patches on the ground, drifting with the wind. */
function paintLayer(ctx: CanvasRenderingContext2D, lane: Lane, timeS: number): void {
  const wide = lane.patch_m * SCENE.perM;
  const shift = (timeS * WIND_M_S * SCENE.perM) % (2 * wide);
  const count = Math.ceil(FIELD_W / wide) + 4;
  for (let i = 0; i < count; i += 1) {
    ctx.fillStyle = i % 2 ? "#7fa3ff" : "#33508f";
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.ellipse(lane.x - FIELD_W / 2 + (i - 2) * wide + shift, SCENE.layer, wide / 2, 7, 0, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The star or the planet as it looks now: the same light in both lanes, the disc drawn far too large. */
function paintLight(ctx: CanvasRenderingContext2D, lane: Lane): void {
  const core = 2.5 + 2.2 * Math.max(0, Math.log10(lane.size / STAR_ARCSEC));
  const glow = ctx.createRadialGradient(lane.x, SCENE.light, 0, lane.x, SCENE.light, 26);
  glow.addColorStop(0, NIGHT.star);
  glow.addColorStop(1, "rgba(255,246,220,0)");
  ctx.fillStyle = glow;
  ctx.globalAlpha = Math.min(1, 0.45 * lane.bright);
  ctx.fillRect(lane.x - 26, SCENE.light - 26, 52, 52);
  ctx.fillStyle = NIGHT.star;
  ctx.globalAlpha = Math.min(1, 0.2 + 0.5 * lane.bright);
  ctx.beginPath();
  ctx.arc(lane.x, SCENE.light, core, 0, 2 * Math.PI);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** One lane from the sky to the ground, everything kept inside it. */
function paintLane(ctx: CanvasRenderingContext2D, lane: Lane, field: HTMLCanvasElement, timeS: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(lane.x - FIELD_W / 2, 0, FIELD_W, SCENE.ground + FIELD_H);
  ctx.clip();
  paintBeam(ctx, lane);
  paintLayer(ctx, lane, timeS);
  paintLight(ctx, lane);
  ctx.drawImage(field, lane.x - FIELD_W / 2, SCENE.ground, FIELD_W, FIELD_H);
  // A telescope is wider than the strip of ground is high: its ring stays on the ground, off the beam.
  ctx.beginPath();
  ctx.rect(lane.x - FIELD_W / 2, SCENE.ground, FIELD_W, FIELD_H);
  ctx.clip();
  ctx.strokeStyle = NIGHT.eye;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const ring = Math.max(3, (lane.aperture_m / 2) * SCENE.perM);
  ctx.arc(lane.x, SCENE.ground + FIELD_H / 2, ring, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = NIGHT.ink;
  ctx.textAlign = "center";
  ctx.font = "600 14px sans-serif";
  ctx.fillText(lane.title, lane.x, 20);
  ctx.fillText(lane.words, lane.x, SCENE.ground + FIELD_H + 24);
}

/**
 * The star on the left, the reader's disc on the right: the light as it looks now, the layer with
 * the way through it, and the pattern on the ground from above with the opening in it. Across, the
 * layer, the way and the ground are to one scale.
 */
export function SkyView({
  setup,
  shown,
  pattern,
  timeS,
}: {
  setup: Setup;
  shown: TwinkleFigures;
  pattern: readonly Wave[];
  timeS: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const canvas = useRef<HTMLCanvasElement>(null);
  const small = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    small.current ??= Object.assign(document.createElement("canvas"), { width: FIELD.columns, height: FIELD.rows });
    const w = (key: string, o?: Record<string, string>) => t(`experiments.twinkle.scene.${key}`, o);
    const words = (share: number) => w("light", { n: formatNumber(100 * share, percentDigits(share), locale) });
    const size = formatNumber(setup.size_arcsec, sizeDigits(setup.size_arcsec), locale);
    const common = { aperture_m: setup.aperture_m, patch_m: shown.patch_m };
    const lanes: Lane[] = [
      {
        ...common,
        x: LANES[0],
        title: w("star"),
        words: words(shown.star),
        size: STAR_ARCSEC,
        width_m: STAR_ARCSEC * ARCSEC * shown.distance_m,
        bright: seen(pattern, timeS, false),
      },
      {
        ...common,
        x: LANES[1],
        title: w("disc", { size }),
        words: words(shown.disc),
        size: setup.size_arcsec,
        width_m: shown.width_m,
        bright: seen(pattern, timeS, true),
      },
    ];
    ctx.setTransform(SCENE.sharp, 0, 0, SCENE.sharp, 0, 0);
    ctx.fillStyle = NIGHT.sky;
    ctx.fillRect(0, 0, SCENE.width, SCENE.height);
    lanes.forEach((lane, i) => {
      if (!small.current) return;
      paintField(small.current, ground(pattern, timeS, i === 1, FIELD.columns, FIELD.rows, FIELD.cell));
      paintLane(ctx, lane, small.current, timeS);
    });
    ctx.font = "12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(w("layer"), LANES[0] - FIELD_W / 2, SCENE.layer - 14);
  }, [setup, shown, pattern, timeS, t, locale]);
  return (
    <canvas
      ref={canvas}
      width={SCENE.width * SCENE.sharp}
      height={SCENE.height * SCENE.sharp}
      role="img"
      aria-label={t("experiments.twinkle.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide} object-contain`}
    />
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 176, left: 38, right: 306, top: 24, base: 134 } as const;
/** The light curve: how long a stretch (s), in how many steps, and its top, times the mean. */
const CURVE = { span: 0.1, steps: 160, most: 3 } as const;

/** The chart's two axes and the words over the upright one. */
function Axes({ label }: { label: string }) {
  return (
    <>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <text x={4} y={12} fontSize={10} className="fill-current">
        {label}
      </text>
    </>
  );
}

/** The light through the opening over the last tenth of a second: the star's and the disc's (dashed). */
export function LightChart({ pattern, timeS }: { pattern: readonly Wave[]; timeS: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.twinkle.curve.${key}`);
  const y = (light: number) => CHART.base - (Math.min(CURVE.most, light) / CURVE.most) * (CHART.base - CHART.top);
  const curve = (disc: boolean) =>
    Array.from({ length: CURVE.steps + 1 }, (_, i) => {
      const past = i / CURVE.steps;
      const light = seen(pattern, timeS - CURVE.span * (1 - past), disc);
      return `${(CHART.left + past * (CHART.right - CHART.left)).toFixed(1)},${y(light).toFixed(1)}`;
    }).join(" ");
  const lines = [
    { key: "star", disc: false, hue: hue(STAR_HUE), dash: undefined, at: 38 },
    { key: "disc", disc: true, hue: hue(DISC_HUE), dash: "5 3", at: 172 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.twinkle.view_curve")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes label={c("axis_light")} />
      {[0, 1, 2, 3].map((times) => (
        <text key={times} x={CHART.left - 4} y={y(times) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(100 * times, 0, locale)}
        </text>
      ))}
      {lines.map((line) => (
        <g key={line.key}>
          <polyline
            points={curve(line.disc)}
            fill="none"
            stroke={line.hue}
            strokeWidth={2}
            strokeDasharray={line.dash}
          />
          <line
            x1={line.at}
            y1={165}
            x2={line.at + 18}
            y2={165}
            stroke={line.hue}
            strokeWidth={2}
            strokeDasharray={line.dash}
          />
          <text x={line.at + 23} y={168} fontSize={10} className="fill-current">
            {c(line.key)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.base + 14} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis_time")}
      </text>
    </svg>
  );
}

const CURVE_POINTS = 48;
/** The bodies named under the chart; Venus would stand on Jupiter's name. */
const NAMED = [{ key: "sirius", size: STAR_ARCSEC }, ...BODIES.filter((body) => body.key !== "venus")];

/** How strongly the light fluctuates over the disc's width, from a star's to a planet's, with the reader's disc on it. */
export function SizeChart({ setup, shown }: { setup: Setup; shown: TwinkleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.twinkle.size.${key}`);
  const [least, most] = SIZES_ARCSEC;
  const { altitude_deg, aperture_m, fried_m } = setup;
  const curve = useMemo(() => {
    const air = { size_arcsec: least, altitude_deg, aperture_m, fried_m };
    return Array.from({ length: CURVE_POINTS + 1 }, (_, i) => {
      const size = least * (most / least) ** (i / CURVE_POINTS);
      return [size, Math.sqrt(index(air, size))] as const;
    });
  }, [least, most, altitude_deg, aperture_m, fried_m]);
  const x = (size: number) =>
    CHART.left + (Math.log(size / least) / Math.log(most / least)) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - (share / (1.05 * curve[0][1])) * (CHART.base - CHART.top);
  const patch = x(shown.patch_m / (shown.distance_m * ARCSEC));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.twinkle.view_size")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes label={s("axis_light")} />
      <text x={CHART.left - 4} y={y(curve[0][1]) + 3} fontSize={10} textAnchor="end" className="fill-current">
        {formatNumber(100 * curve[0][1], percentDigits(curve[0][1]), locale)}
      </text>
      <text x={CHART.left - 4} y={CHART.base + 3} fontSize={10} textAnchor="end" className="fill-current">
        0
      </text>
      <line x1={patch} y1={CHART.top - 6} x2={patch} y2={CHART.base} stroke="currentColor" strokeDasharray="3 3" />
      <text x={patch} y={12} fontSize={10} textAnchor="middle" className="fill-current">
        {s("patch")}
      </text>
      <polyline
        points={curve.map(([size, share]) => `${x(size).toFixed(1)},${y(share).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(DISC_HUE)}
        strokeWidth={2}
      />
      <circle cx={x(setup.size_arcsec)} cy={y(shown.disc)} r={4} fill={hue(DISC_HUE)} />
      {NAMED.map((body) => (
        <g key={body.key} fontSize={10} textAnchor="middle" className="fill-current">
          <line x1={x(body.size)} y1={CHART.base} x2={x(body.size)} y2={CHART.base + 5} stroke="currentColor" />
          <text x={x(body.size)} y={CHART.base + 16}>
            {t(`experiments.twinkle.bodies.${body.key}`)}
          </text>
          <text x={x(body.size)} y={CHART.base + 29}>
            {formatNumber(body.size, sizeDigits(body.size), locale)}″
          </text>
        </g>
      ))}
    </svg>
  );
}
