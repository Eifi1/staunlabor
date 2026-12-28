/**
 * The drawings of the page about the football that is a wave: `FilmView` (the dots), `ChanceChart` (the dots counted against the model),
 * `SetupView` (oven, slits, grating, film) and `TrickView` (how far apart the stripes stand, by the mass of what flies).
 *
 * The page holds the state and the play, `buckywave-sections.tsx` the text. Every number drawn is the port's (`simulate/buckywave.ts`).
 */

import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { beamUm, CELLS, HALF_UM, MASS_DA, stripeUm, type Setup, type Thing } from "./simulate/buckywave";
import { STAGE, VIEW_FRAME } from "./stage";

const WAVE_HUE = 2;
const COUNT_HUE = 4;
const BEAM_HUE = 1;

/** The film in the canvas's pixels. */
const FILM = { width: 1120, height: 560, ground: "#0b1120", dot: "#dbeafe", latest: "#fbbf24" };
/** How big and how opaque a dot is, by how many there are: few must be seen one by one, many must not run into a white field. */
const DOTS = [
  { upTo: 150, size: 11, alpha: 1 },
  { upTo: 1500, size: 7, alpha: 0.85 },
  { upTo: Infinity, size: 5, alpha: 0.6 },
];
/** The bars of the count across the film. */
export const BARS = 100;

/** The dots of one film, in the batches they came in. */
export type Batches = readonly Float64Array[];

function paint(ctx: CanvasRenderingContext2D, dots: Float64Array, size: number, colour: string): void {
  ctx.fillStyle = colour;
  for (let i = 0; i < dots.length; i += 2) {
    const x = ((dots[i] + HALF_UM) / (2 * HALF_UM)) * FILM.width;
    ctx.fillRect(x - size / 2, (1 - dots[i + 1]) * FILM.height - size / 2, size, size);
  }
}

/** The film from the front, a bright dot for every ball, the newest in another colour while they are few. */
export function FilmView({ batches, count }: { batches: Batches; count: number }) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    const { size, alpha } = DOTS.find(({ upTo }) => count <= upTo) ?? DOTS[0];
    ctx.globalAlpha = 1;
    ctx.fillStyle = FILM.ground;
    ctx.fillRect(0, 0, FILM.width, FILM.height);
    ctx.globalAlpha = alpha;
    for (const dots of batches) paint(ctx, dots, size, FILM.dot);
    const last = batches[batches.length - 1];
    if (last && count <= DOTS[0].upTo) paint(ctx, last.slice(-2), 1.7 * size, FILM.latest);
  }, [batches, count]);
  return (
    <canvas
      ref={canvas}
      width={FILM.width}
      height={FILM.height}
      role="img"
      aria-label={t("experiments.buckywave.view_film")}
      className={`object-contain ${VIEW_FRAME} ${STAGE.wide}`}
    />
  );
}

/** The count's frame in its own units, its ends the film's. */
const CHART = { width: 400, height: 170, top: 12, base: 138 };

/** The dots counted in a hundred bars across the film, as shares of all, and the line the model gives for the same bars. */
export function ChanceChart({ found, hits, count }: { found: Float64Array; hits: readonly number[]; count: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const expected = useMemo(() => {
    const each = CELLS / BARS;
    return Array.from({ length: BARS }, (_, b) => found.subarray(b * each, (b + 1) * each).reduce((s, p) => s + p, 0));
  }, [found]);
  const { width, height, top, base } = CHART;
  const shares = hits.map((n) => (count === 0 ? 0 : n / count));
  const most = 1.06 * Math.max(...expected, ...shares);
  const bar = width / BARS;
  const y = (share: number) => base - (share / most) * (base - top);
  const line = expected.map((share, b) => `${((b + 0.5) * bar).toFixed(1)},${y(share).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.buckywave.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path
        d={shares.map((s, b) => (s > 0 ? `M${b * bar},${base}V${y(s).toFixed(1)}h${bar}V${base}Z` : "")).join("")}
        fill={hue(COUNT_HUE)}
        fillOpacity={0.6}
      />
      <polyline points={line} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={2} />
      <line x1={0} y1={base} x2={width} y2={base} stroke="currentColor" />
      {[-100, 0, 100].map((um) => {
        const x = ((um + HALF_UM) / (2 * HALF_UM)) * width;
        return (
          <g key={um}>
            <line x1={x} y1={base} x2={x} y2={base + 5} stroke="currentColor" />
            <text x={x} y={base + 20} fontSize={13} textAnchor="middle" className="fill-current">
              {`${formatNumber(um, 0, locale)}\u00a0µm`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The setup in its own units, from left to right; `um` is how many units a µm on the film makes. */
const SCENE = {
  ...{ width: 360, height: 210, middle: 96, reach: 74, um: 0.42 },
  ...{ oven: 36, first: 98, second: 168, grating: 196, film: 326 },
};
/** The stripes drawn to each side. */
const FAN = [-2, -1, 0, 1, 2];

/** A wall with a gap in the middle. */
function Slit({ x, gap }: { x: number; gap: number }) {
  const { middle, reach } = SCENE;
  return (
    <>
      <rect x={x - 3} y={middle - reach} width={6} height={reach - gap / 2} className="fill-current" />
      <rect x={x - 3} y={middle + gap / 2} width={6} height={reach - gap / 2} className="fill-current" />
    </>
  );
}

/** Seen from above and not to scale: the oven, the two slits, the grating, the ways to the stripes, and the film. */
export function SetupView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.buckywave.scene.${key}`);
  const { width, height, middle, reach, um, oven, first, second, grating, film } = SCENE;
  const apart = stripeUm(MASS_DA[setup.thing], setup.speed_m_s) * um;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.buckywave.view_setup")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={oven + 20} y1={middle} x2={grating} y2={middle} stroke={hue(WAVE_HUE)} strokeWidth={2} />
      {FAN.map((n) => (
        <line
          key={n}
          x1={grating}
          y1={middle}
          x2={film - 4}
          y2={middle + n * apart}
          stroke={hue(WAVE_HUE)}
          strokeWidth={2}
          strokeOpacity={1 - 0.32 * Math.abs(n)}
        />
      ))}
      <rect
        x={oven - 20}
        y={middle - 20}
        width={40}
        height={40}
        rx={6}
        fill={hue(BEAM_HUE)}
        fillOpacity={0.35}
        stroke={hue(BEAM_HUE)}
        strokeWidth={2}
      />
      <Slit x={first} gap={12} />
      <Slit x={second} gap={9} />
      <line
        x1={grating}
        y1={middle - 22}
        x2={grating}
        y2={middle + 22}
        stroke={hue(COUNT_HUE)}
        strokeWidth={6}
        strokeDasharray="3 3"
      />
      <rect
        x={film - 3}
        y={middle - reach - 6}
        width={6}
        height={2 * reach + 12}
        fill={FILM.ground}
        stroke="currentColor"
      />
      <g fontSize={13} textAnchor="middle" className="fill-current">
        <text x={oven} y={middle + 38}>
          {s("oven")}
        </text>
        <text x={(first + second) / 2} y={middle + reach + 18}>
          {s("slits")}
        </text>
        <text x={grating + 34} y={middle + reach + 34}>
          {s("grating")}
        </text>
        <text x={film} y={middle + reach + 22}>
          {s("film")}
        </text>
      </g>
      <line
        x1={grating}
        y1={middle + 28}
        x2={grating + 26}
        y2={middle + reach + 20}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
    </svg>
  );
}

/** The trick's axes, both by powers of ten: the mass from left to right, the stripes' distance upwards. */
const TRICK = {
  ...{ width: 360, height: 250, left: 46, right: 350, top: 12, base: 214 },
  ...{ least: 300, most: 400_000, low: 0.05, high: 200 },
};
/** The page's starting speed, m/s: the chart holds it for everything. */
const SPEED = 120;
/** What the chart marks, and on which side of its dot the name stands. */
const MARKS: { thing: Thing; dx: number; dy: number; anchor: "start" | "end" }[] = [
  { thing: "c60", dx: 9, dy: -5, anchor: "start" },
  { thing: "dye", dx: 9, dy: -5, anchor: "start" },
  { thing: "giant", dx: 9, dy: -5, anchor: "start" },
  { thing: "clump", dx: -10, dy: 6, anchor: "end" },
];

/** How far apart the stripes stand on the film, by the mass of what flies at 120 m/s, and how wide the beam is that must part them. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base, least, most, low, high } = TRICK;
  const x = (mass: number) => left + (Math.log(mass / least) / Math.log(most / least)) * (right - left);
  const y = (um: number) => base - (Math.log(um / low) / Math.log(high / low)) * (base - top);
  const beam = beamUm();
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.buckywave.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={y(beam)} width={right - left} height={base - y(beam)} fill={hue(BEAM_HUE)} fillOpacity={0.12} />
      <line
        x1={left}
        y1={y(beam)}
        x2={right}
        y2={y(beam)}
        stroke={hue(BEAM_HUE)}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <line
        x1={x(least)}
        y1={y(stripeUm(least, SPEED))}
        x2={x(most)}
        y2={y(stripeUm(most, SPEED))}
        stroke={hue(WAVE_HUE)}
        strokeWidth={2.4}
      />
      <path d={`M${left},${top}V${base}H${right}`} fill="none" stroke="currentColor" />
      <g fontSize={13} className="fill-current">
        {[0.1, 1, 10, 100].map((um) => (
          <text key={um} x={left - 6} y={y(um) + 4} textAnchor="end">
            {formatNumber(um, um < 1 ? 1 : 0, locale)}
          </text>
        ))}
        {[1000, 10_000, 100_000].map((mass) => (
          <g key={mass}>
            <line x1={x(mass)} y1={base} x2={x(mass)} y2={base + 5} stroke="currentColor" />
            <text x={x(mass)} y={base + 20} textAnchor="middle">
              {formatNumber(mass, 0, locale)}
            </text>
          </g>
        ))}
        <text x={right - 4} y={y(beam) - 7} textAnchor="end">
          {t("experiments.buckywave.trick.beam", { um: formatNumber(beam, 1, locale) })}
        </text>
        {MARKS.map(({ thing, dx, dy, anchor }) => {
          const [cx, cy] = [x(MASS_DA[thing]), y(stripeUm(MASS_DA[thing], SPEED))];
          return (
            <g key={thing}>
              <circle cx={cx} cy={cy} r={4.5} fill={hue(WAVE_HUE)} />
              <text x={cx + dx} y={cy + dy} textAnchor={anchor}>
                {t(`experiments.buckywave.things.${thing}`)}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
