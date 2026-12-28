/**
 * The drawings of the page of what an ordinary light microscope does not see: `PictureView`, `LensView`, `EnlargedView`.
 *
 * Apart from `microscopelimit-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `microscopelimit-sections.tsx` the text below it. Every light drawn is the port's (`simulate/microscopelimit.ts`), in the
 * colour of its wavelength; a picture's brightest place is always drawn as bright as the screen has that colour.
 */

import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { linearRgb, matching, onScreen } from "./simulate/colour";
import { along, INDEX, spot, type LimitFigures, type Setup } from "./simulate/microscopelimit";
import { STAGE, VIEW_FRAME } from "./stage";

/** The dark of the eyepiece, the same in light and dark. */
const NIGHT = { ground: "#0b1020", ink: "#e8ecf5", faint: "#9aa6c4" } as const;
/** The canvases are drawn so many times finer than their own units. */
const SHARP = 2;
const FONT = "14px sans-serif";

/** Where a picture lies on its canvas and how wide the specimen in it is, nm. */
interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
  across_nm: number;
}

/** 256 steps from black to the light's colour at its brightest. */
function shades(nm: number): number[][] {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return Array.from({ length: 256 }, (_, k) =>
    onScreen(rgb.map((c) => (Math.max(0, c / top) * k) / 255)).map((c) => Math.round(255 * c)),
  );
}

/** What the lens makes of the two points, painted into `frame`: a point's light by its distance is read from a table. */
function paintPicture(ctx: CanvasRenderingContext2D, setup: Setup, peak: number, frame: Frame): void {
  const small = document.createElement("canvas");
  [small.width, small.height] = [Math.round(frame.width), Math.round(frame.height)];
  const inner = small.getContext("2d");
  if (!inner) return;
  const nm = frame.across_nm / small.width;
  const half = setup.apart_nm / 2;
  const reach = Math.hypot(frame.across_nm / 2 + half, (nm * small.height) / 2);
  const steps = 600;
  const table = Array.from({ length: steps + 2 }, (_, k) => spot(setup, (k * reach) / steps));
  const light = (r: number) => {
    const at = (r / reach) * steps;
    const k = Math.min(steps, Math.floor(at));
    return table[k] + (at - k) * (table[k + 1] - table[k]);
  };
  const colours = shades(setup.light_nm);
  const image = inner.createImageData(small.width, small.height);
  for (let row = 0; row < small.height; row++) {
    const y = (row + 0.5 - small.height / 2) * nm;
    for (let column = 0; column < small.width; column++) {
      const x = (column + 0.5 - small.width / 2) * nm;
      const both = light(Math.hypot(x - half, y)) + light(Math.hypot(x + half, y));
      const [r, g, b] = colours[Math.min(255, Math.round((255 * both) / peak))];
      image.data.set([r, g, b, 255], 4 * (row * small.width + column));
    }
  }
  inner.putImageData(image, 0, 0);
  ctx.drawImage(small, frame.x, frame.y, frame.width, frame.height);
}

/** A curve over `frame`'s width: `light` by the place on the specimen, nm, the peak at the frame's top. */
function paintCurve(ctx: CanvasRenderingContext2D, frame: Frame, peak: number, light: (nm: number) => number): void {
  ctx.beginPath();
  for (let x = 0; x <= frame.width; x += 1.5) {
    const y = frame.y + frame.height * (1 - light((x / frame.width - 0.5) * frame.across_nm) / peak);
    if (x === 0) ctx.moveTo(frame.x + x, y);
    else ctx.lineTo(frame.x + x, y);
  }
  ctx.stroke();
}

/** The main canvas in its own units: the points as they lie, their picture, the brightness along the line through them, a ruler. */
const VIEW = { width: 420, height: 404, left: 12, wide: 396, across_nm: 1600 } as const;
const POINTS_Y = 44;
const PICTURE: Frame = { x: VIEW.left, y: 88, width: VIEW.wide, height: 178, across_nm: VIEW.across_nm };
const CURVE: Frame = { x: VIEW.left, y: 300, width: VIEW.wide, height: 66, across_nm: VIEW.across_nm };
const RULER_NM = 200;

interface Words {
  points: string;
  picture: string;
  curve: string;
  ruler: string;
}

function paintView(ctx: CanvasRenderingContext2D, setup: Setup, peak: number, words: Words): void {
  const scale = VIEW.wide / VIEW.across_nm;
  const half = setup.apart_nm / 2;
  ctx.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  ctx.fillStyle = NIGHT.ground;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.font = FONT;
  ctx.fillStyle = NIGHT.ink;
  ctx.fillText(words.points, VIEW.left, 20);
  ctx.fillText(words.picture, VIEW.left, 80);
  ctx.fillText(words.curve, VIEW.left, 288);
  for (const at of [-half, half]) {
    ctx.beginPath();
    ctx.arc(VIEW.width / 2 + at * scale, POINTS_Y, 2.5, 0, 2 * Math.PI);
    ctx.fill();
  }
  paintPicture(ctx, setup, peak, PICTURE);
  ctx.strokeStyle = NIGHT.faint;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 3]);
  for (const at of [-half, half]) paintCurve(ctx, CURVE, peak, (nm) => spot(setup, nm - at));
  ctx.setLineDash([]);
  ctx.strokeStyle = NIGHT.ink;
  ctx.lineWidth = 2;
  paintCurve(ctx, CURVE, peak, (nm) => along(setup, nm));
  ctx.fillRect(VIEW.left, 386, RULER_NM * scale, 3);
  ctx.fillText(words.ruler, VIEW.left + RULER_NM * scale + 8, 392);
}

/** The two points as they lie, what the lens makes of them, and how bright it is along the line through both. */
export function PictureView({ setup, shown }: { setup: Setup; shown: LimitFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    const s = (key: string, o?: Record<string, string>) => t(`experiments.microscopelimit.scene.${key}`, o);
    paintView(ctx, setup, shown.peak, {
      points: s("points"),
      picture: s("picture"),
      curve: s("curve"),
      ruler: s("ruler", { nm: formatNumber(RULER_NM, 0, locale) }),
    });
  }, [setup, shown, t, locale]);
  return (
    <canvas
      ref={canvas}
      width={VIEW.width * SHARP}
      height={VIEW.height * SHARP}
      role="img"
      aria-label={t("experiments.microscopelimit.view_picture")}
      style={{ background: NIGHT.ground }}
      className={`${VIEW_FRAME} ${STAGE.wide} object-contain`}
    />
  );
}

/** The trick's canvas: the same picture three times, each three times as large as the one before. */
const PANELS = { width: 420, height: 172, top: 30, size: 130, gap: 7, across_nm: 3600, times: [1, 3, 9] } as const;

function paintPanels(ctx: CanvasRenderingContext2D, setup: Setup, peak: number, words: readonly string[]): void {
  ctx.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  ctx.fillStyle = NIGHT.ground;
  ctx.fillRect(0, 0, PANELS.width, PANELS.height);
  ctx.font = FONT;
  PANELS.times.forEach((times, k) => {
    const x = 8 + k * (PANELS.size + PANELS.gap);
    const across_nm = PANELS.across_nm / times;
    paintPicture(ctx, setup, peak, { x, y: PANELS.top, width: PANELS.size, height: PANELS.size, across_nm });
    ctx.fillStyle = NIGHT.ink;
    ctx.fillText(words[k], x, 20);
    ctx.strokeStyle = NIGHT.faint;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, PANELS.top, PANELS.size, PANELS.size);
    if (k < PANELS.times.length - 1) return;
    // Where the points lie, in the largest picture only: black, since the spot under them is bright.
    ctx.strokeStyle = NIGHT.ground;
    ctx.lineWidth = 2;
    const [middle, half] = [PANELS.top + PANELS.size / 2, ((setup.apart_nm / 2) * PANELS.size) / across_nm];
    for (const at of [x + PANELS.size / 2 - half, x + PANELS.size / 2 + half]) {
      ctx.beginPath();
      ctx.moveTo(at - 5, middle);
      ctx.lineTo(at + 5, middle);
      ctx.moveTo(at, middle - 5);
      ctx.lineTo(at, middle + 5);
      ctx.stroke();
    }
  });
}

/** The same two points, magnified more and more: the spot grows with the picture and stays one. */
export function EnlargedView({ setup, shown }: { setup: Setup; shown: LimitFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    const words = PANELS.times.map((times) => `${formatNumber(times, 0, locale)} ×`);
    paintPanels(ctx, setup, shown.peak, words);
  }, [setup, shown, locale]);
  return (
    <canvas
      ref={canvas}
      width={PANELS.width * SHARP}
      height={PANELS.height * SHARP}
      role="img"
      aria-label={t("experiments.microscopelimit.view_enlarged")}
      style={{ background: NIGHT.ground }}
      className={`${VIEW_FRAME} ${STAGE.wide} object-contain`}
    />
  );
}

/** The lens from the side, in its own units: the point's height, the cover glass's top, the lens's face, both layers equally thick. */
const LENS = { width: 420, height: 256, middle: 210, point: 176, glass: 148, face: 120, top: 34 } as const;
const LAYER = LENS.point - LENS.glass;
const BEAM_HUE = 0;
const LOST_HUE = 3;
/** How much slanter than the last ray that gets out the reflected one is drawn, degrees. */
const TOO_SLANT = 10;

const tan = (deg: number) => Math.tan((deg * Math.PI) / 180);

/** The cone of light on its way from the point through the cover glass and what fills the gap into the lens. */
export function LensView({ setup, shown }: { setup: Setup; shown: LimitFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.microscopelimit.lens.${key}`, o);
  const deg = (value: number) => formatNumber(value, 1, locale);
  const out = LAYER * tan(shown.glass_deg);
  const wide = out + LAYER * tan(setup.half_angle_deg);
  const lost =
    setup.medium === "oil"
      ? null
      : LAYER * tan((Math.asin(INDEX[setup.medium] / INDEX.oil) * 180) / Math.PI + TOO_SLANT);
  const { middle, point, glass, face, top } = LENS;
  const beam = `M${middle},${point} L${middle - out},${glass} L${middle - wide},${face} H${middle + wide} L${middle + out},${glass} Z`;
  const edge = wide + 8;
  return (
    <svg
      viewBox={`0 0 ${LENS.width} ${LENS.height}`}
      role="img"
      aria-label={t("experiments.microscopelimit.view_lens")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={glass} width={LENS.width} height={LAYER} fill="currentColor" fillOpacity={0.12} />
      <line x1={0} y1={point} x2={LENS.width} y2={point} stroke="currentColor" />
      <line x1={0} y1={glass} x2={LENS.width} y2={glass} stroke="currentColor" />
      <path
        d={`M${middle - edge},${face} H${middle + edge} L${middle + Math.max(edge, 90)},${top} H${middle - Math.max(edge, 90)} Z`}
        fill="currentColor"
        fillOpacity={0.12}
        stroke="currentColor"
      />
      <path d={beam} fill={hue(BEAM_HUE)} fillOpacity={0.3} stroke={hue(BEAM_HUE)} strokeWidth={2} />
      {lost !== null && (
        <polyline
          points={`${middle},${point} ${middle + lost},${glass} ${middle + 2 * lost},${point}`}
          fill="none"
          stroke={hue(LOST_HUE)}
          strokeWidth={2}
          strokeDasharray="5 3"
        />
      )}
      <circle cx={middle} cy={point} r={4} fill="currentColor" />
      <g fontSize={14} className="fill-current">
        <text x={middle} y={82} textAnchor="middle">
          {s("lens")}
        </text>
        <text x={10} y={139}>
          {s(setup.medium)}
        </text>
        <text x={10} y={167}>
          {s("glass")}
        </text>
        <text x={10} y={210}>
          {s("alpha", { deg: deg(setup.half_angle_deg) })}
        </text>
        <text x={10} y={236}>
          {s("theta", { deg: deg(shown.glass_deg) })}
        </text>
      </g>
    </svg>
  );
}
