/**
 * The drawings of the mirror that wobbles: `TelescopeView`, `PushersChart`, `PatchesView`.
 *
 * Apart from `adaptivemirror-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `adaptivemirror-sections.tsx` the text below it. Every wave, star and sharpness drawn is the port's
 * (`simulate/adaptivemirror.ts`).
 */

import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BOUNDS,
  FIELD_ARCSEC,
  GRID,
  LAMBDA_M,
  LEAST_STREHL,
  PIXELS,
  VISIBLE_M,
  calmM,
  fronts,
  star,
  strehl,
  type Setup,
  type Wave,
} from "./simulate/adaptivemirror";
import { STAGE, VIEW_FRAME } from "./stage";

const INFRARED_HUE = 4;
const VISIBLE_HUE = 2;

/** The scene in its own units, drawn twice as fine: the section on top, its three rows' middles, the two stars below. */
const SCENE = { width: 570, height: 430, sharp: 2 } as const;
const SECTION = { left: 150, right: 550, arriving: 44, mirror: 100, plate: 128, leaving: 168 } as const;
/** So many units for a micrometre of the wave's bend, and how far a row may reach from its middle. */
const PER_UM = 3.6;
const REACH = 24;
const STARS = { size: 176, top: 222, centres: [150, 420] } as const;
/** The rulers: a bend, in micrometres, and an angle, in arcseconds. */
const RULER = { um: 5, arcsec: 0.5 } as const;
/** The night's colours, the same in light and dark. */
const NIGHT = { ground: "#0b1020", ink: "#e8ecf5", faint: "#64748b", air: "#7fa3ff", mirror: "#ffd166" } as const;
const UM_PER_RADIAN = (LAMBDA_M / (2 * Math.PI)) * 1e6;

/** A row of phases as heights in micrometres about their mean. */
function heights(row: readonly number[]): number[] {
  const mean = row.reduce((sum, value) => sum + value, 0) / row.length;
  return row.map((value) => (value - mean) * UM_PER_RADIAN);
}

/** How far down a height is drawn, in a row with its middle at `middle`. */
const drawnAt = (middle: number, um: number) => middle - Math.min(REACH, Math.max(-REACH, um * PER_UM));

/** Where a point of the opening stands in the section, `share` of the way across. */
const across = (share: number) => SECTION.left + share * (SECTION.right - SECTION.left);

function paintLine(ctx: CanvasRenderingContext2D, um: readonly number[], middle: number, colour: string): void {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3;
  ctx.beginPath();
  um.forEach((value, i) => ctx.lineTo(across((i + 0.5) / GRID), drawnAt(middle, value)));
  ctx.stroke();
}

/** The mirror from the side: its surface, the pushers behind it and the plate they stand on. */
function paintMirror(ctx: CanvasRenderingContext2D, um: readonly number[], pushers: number): void {
  ctx.strokeStyle = NIGHT.faint;
  ctx.lineWidth = Math.min(5, 120 / pushers);
  for (let k = 0; k < pushers; k += 1) {
    const share = k / (pushers - 1);
    const height = um[Math.min(GRID - 1, Math.floor(share * GRID))];
    ctx.beginPath();
    ctx.moveTo(across(share), drawnAt(SECTION.mirror, height));
    ctx.lineTo(across(share), SECTION.plate);
    ctx.stroke();
  }
  ctx.fillStyle = NIGHT.faint;
  ctx.fillRect(SECTION.left - 4, SECTION.plate, SECTION.right - SECTION.left + 8, 6);
  paintLine(ctx, um, SECTION.mirror, NIGHT.mirror);
}

/** A star's picture, its own brightest spot white; the root of the brightness, so that its faint halo shows. */
function paintStar(small: HTMLCanvasElement, picture: readonly (readonly number[])[], peak: number): void {
  const ctx = small.getContext("2d");
  if (!ctx) return;
  const image = ctx.createImageData(PIXELS, PIXELS);
  picture.forEach((row, q) =>
    row.forEach((value, k) => {
      const light = Math.round(255 * Math.sqrt(value / peak));
      image.data.set([light, light, light, 255], 4 * (q * PIXELS + k));
    }),
  );
  ctx.putImageData(image, 0, 0);
}

/** The scene's words, in the reader's language. */
interface Words {
  arriving: string;
  mirror: string;
  leaving: string;
  um: string;
  arcsec: string;
  titles: readonly [string, string];
  peaks: readonly [string, string];
}

function paintWords(ctx: CanvasRenderingContext2D, words: Words): void {
  ctx.fillStyle = NIGHT.ink;
  ctx.textAlign = "left";
  ctx.font = "14px sans-serif";
  ctx.fillText(words.arriving, 14, SECTION.arriving - 6);
  ctx.fillText(words.mirror, 14, SECTION.mirror + 5);
  ctx.fillText(words.leaving, 14, SECTION.leaving + 5);
  ctx.fillRect(16, SECTION.arriving + 4, 2, RULER.um * PER_UM);
  ctx.font = "13px sans-serif";
  ctx.fillText(words.um, 24, SECTION.arriving + 18);
  ctx.textAlign = "center";
  const middle = (STARS.centres[0] + STARS.centres[1]) / 2;
  const wide = (RULER.arcsec / FIELD_ARCSEC) * STARS.size;
  ctx.fillRect(middle - wide / 2, STARS.top + STARS.size - 8, wide, 2);
  ctx.fillText(words.arcsec, middle, STARS.top + STARS.size - 14);
  STARS.centres.forEach((x, k) => {
    ctx.font = "600 14px sans-serif";
    ctx.fillText(words.titles[k], x, STARS.top - 9);
    ctx.font = "13px sans-serif";
    ctx.fillText(words.peaks[k], x, STARS.top + STARS.size + 20);
  });
}

/**
 * The telescope at a moment: a section through the wave as it arrives, the mirror with its pushers and the wave as it
 * leaves, and under it the star with the mirror held still and with it at work.
 */
export function TelescopeView({ setup, air, moment }: { setup: Setup; air: readonly Wave[]; moment: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const canvas = useRef<HTMLCanvasElement>(null);
  const small = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    small.current ??= Object.assign(document.createElement("canvas"), { width: PIXELS, height: PIXELS });
    const picture = small.current;
    const { bent, left } = fronts(setup, air, moment);
    const row = GRID / 2;
    ctx.setTransform(SCENE.sharp, 0, 0, SCENE.sharp, 0, 0);
    ctx.fillStyle = NIGHT.ground;
    ctx.fillRect(0, 0, SCENE.width, SCENE.height);
    paintLine(ctx, heights(bent[row]), SECTION.arriving, NIGHT.air);
    // The light goes to the mirror and back, so it moves by half of what it takes away.
    paintMirror(ctx, heights(bent[row].map((value, i) => (value - left[row][i]) / 2)), setup.across);
    paintLine(ctx, heights(left[row]), SECTION.leaving, NIGHT.air);
    const peaks = [bent, left].map((front, k) => {
      const seen = star(setup, front);
      const peak = Math.max(...seen.map((line) => Math.max(...line)));
      paintStar(picture, seen, peak);
      ctx.drawImage(picture, STARS.centres[k] - STARS.size / 2, STARS.top, STARS.size, STARS.size);
      return peak;
    });
    const w = (key: string, o?: Record<string, string>) => t(`experiments.adaptivemirror.scene.${key}`, o);
    const said = (peak: number) => w("peak", { n: formatNumber(100 * peak, 0, locale) });
    paintWords(ctx, {
      arriving: w("arriving"),
      mirror: w("mirror"),
      leaving: w("leaving"),
      um: `${formatNumber(RULER.um, 0, locale)} µm`,
      arcsec: `${formatNumber(RULER.arcsec, 1, locale)}″`,
      titles: [w("still"), w("working")],
      peaks: [said(peaks[0]), said(peaks[1])],
    });
  }, [setup, air, moment, t, locale]);
  return (
    <canvas
      ref={canvas}
      width={SCENE.width * SCENE.sharp}
      height={SCENE.height * SCENE.sharp}
      role="img"
      aria-label={t("experiments.adaptivemirror.view_telescope")}
      className={`${VIEW_FRAME} ${STAGE.wide} object-contain`}
    />
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 360, height: 206, left: 40, right: 346, top: 44, base: 166 } as const;
const ROWS = Array.from({ length: BOUNDS.across[1] - BOUNDS.across[0] + 1 }, (_, k) => BOUNDS.across[0] + k);

/** The sharpness over the pushers in a row, in the infrared and in visible light, for this telescope and this air. */
export function PushersChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.adaptivemirror.chart.${key}`);
  const [least, most] = BOUNDS.across;
  const x = (count: number) => CHART.left + ((count - least) / (most - least)) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const curves = useMemo(
    () =>
      [LAMBDA_M, VISIBLE_M].map((wavelength) =>
        ROWS.flatMap((count) => {
          const share = strehl({ ...setup, across: count }, wavelength);
          return share === null ? [] : [{ count, share }];
        }),
      ),
    [setup],
  );
  const lines = [
    { key: "infrared", colour: hue(INFRARED_HUE), points: curves[0], at: CHART.left },
    { key: "visible", colour: hue(VISIBLE_HUE), points: curves[1], at: CHART.left + 160 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.adaptivemirror.view_pushers")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        <text x={8} y={34}>
          {c("sharpness")}
        </text>
        <text x={CHART.right} y={CHART.base + 32} textAnchor="end">
          {c("across")}
        </text>
        {[0, 0.5, 1].map((share) => (
          <text key={share} x={CHART.left - 5} y={y(share) + 4} textAnchor="end">
            {formatNumber(100 * share, 0, locale)}
          </text>
        ))}
        {[2, 10, 20, 30, 40].map((count) => (
          <text key={count} x={x(count)} y={CHART.base + 16} textAnchor="middle">
            {formatNumber(count, 0, locale)}
          </text>
        ))}
      </g>
      <path
        d={`M${CHART.left} ${CHART.top}V${CHART.base}H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      <line
        x1={CHART.left}
        x2={CHART.right}
        y1={y(LEAST_STREHL)}
        y2={y(LEAST_STREHL)}
        stroke="currentColor"
        strokeDasharray="3 3"
        opacity={0.6}
      />
      {lines.map(({ key, colour, points, at }) => {
        const here = points.find(({ count }) => count === setup.across);
        return (
          <g key={key}>
            <line x1={at} x2={at + 14} y1={12} y2={12} stroke={colour} strokeWidth={3} />
            <text x={at + 19} y={16} fontSize={11} className="fill-current">
              {c(key)}
            </text>
            <polyline
              points={points.map(({ count, share }) => `${x(count).toFixed(1)},${y(share).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={colour}
              strokeWidth={2.5}
            />
            {here && <circle cx={x(here.count)} cy={y(here.share)} r={4.5} fill={colour} />}
          </g>
        );
      })}
    </svg>
  );
}

/** The two openings of the trick's drawing: their middles and their radius. */
const DISCS = { centres: [92, 268], y: 100, radius: 72 } as const;

/** A round opening's chords, a calm patch apart, along and across. */
function lattice(cx: number, patches: number): string {
  const gap = (2 * DISCS.radius) / patches;
  const count = Math.floor(DISCS.radius / gap);
  return Array.from({ length: 2 * count + 1 }, (_, k) => (k - count) * gap)
    .map((at) => {
      const half = Math.sqrt(Math.max(0, DISCS.radius ** 2 - at ** 2));
      const upright = `M${(cx + at).toFixed(2)} ${(DISCS.y - half).toFixed(2)}v${(2 * half).toFixed(2)}`;
      return `${upright}M${(cx - half).toFixed(2)} ${(DISCS.y + at).toFixed(2)}h${(2 * half).toFixed(2)}`;
    })
    .join("");
}

/** The same telescope under the same air, cut into calm patches: small ones in visible light, wide ones in the infrared. */
export function PatchesView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const discs = [
    { key: "visible", wavelength: VISIBLE_M, colour: hue(VISIBLE_HUE) },
    { key: "infrared", wavelength: LAMBDA_M, colour: hue(INFRARED_HUE) },
  ].map((disc, k) => ({
    ...disc,
    cx: DISCS.centres[k],
    patches: start.diameter_m / calmM(start.fried_m, disc.wavelength),
  }));
  return (
    <svg
      viewBox="0 0 360 206"
      role="img"
      aria-label={t("experiments.adaptivemirror.view_patches")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {discs.map(({ key, colour, cx, patches }) => (
        <g key={key}>
          <path d={lattice(cx, patches)} stroke={colour} strokeWidth={Math.min(1.2, 24 / patches)} fill="none" />
          <circle cx={cx} cy={DISCS.y} r={DISCS.radius} fill="none" stroke="currentColor" strokeWidth={1.5} />
          <g fontSize={12} textAnchor="middle" className="fill-current">
            <text x={cx} y={18}>
              {t(`experiments.adaptivemirror.chart.${key}`)}
            </text>
            <text x={cx} y={194}>
              {t("experiments.adaptivemirror.trick.patches", { n: formatNumber(patches, 0, locale) })}
            </text>
          </g>
        </g>
      ))}
    </svg>
  );
}
