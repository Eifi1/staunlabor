/**
 * The drawings of the pinhole's page: `SpotView`, `WidthsChart`, `DiscsView`, and how a width is written.
 *
 * Apart from `pinhole-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `pinhole-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/pinhole.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { onScreen } from "./simulate/colour";
import {
  CELLS,
  DISTANCE_M,
  figures,
  type Picture,
  type PinholeFigures,
  type Setup,
  type Shape,
} from "./simulate/pinhole";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue for the hole, its orange for the Sun, a third for the light's spreading. */
const HOLE = 0;
const SUN = 3;
const SPREAD = 2;
/** The spot's colours in light, red, green, blue: the shade round it, and what the Sun adds. */
const SHADE = [0.02, 0.025, 0.045] as const;
const SUNLIGHT = [1, 0.9, 0.62] as const;

const RAD = Math.PI / 180;

/** A width as one reads it off a ruler: millimetres, from ten centimetres up in centimetres. */
export function lengthText(mm: number, locale: string): string {
  if (mm >= 99.95) return `${formatNumber(mm / 10, 1, locale)}\u00a0cm`;
  return `${formatNumber(mm, mm < 0.995 ? 2 : 1, locale)}\u00a0mm`;
}

/** The hole's outline round (x, y), its width `size`; the triangle about its centre of gravity, as the engine has it. */
function holePath(shape: Shape, x: number, y: number, size: number): string {
  const r = size / 2;
  if (shape === "round") return `M${x - r},${y} a${r},${r} 0 1 0 ${size},0 a${r},${r} 0 1 0 ${-size},0 Z`;
  if (shape === "square") return `M${x - r},${y - r} h${size} v${size} h${-size} Z`;
  const foot = y + size / (2 * Math.sqrt(3));
  return `M${x - r},${foot} h${size} L${x},${y - size / Math.sqrt(3)} Z`;
}

/** The spot as a PNG, its brightest point always drawn as bright; none without a canvas. */
function paint(spot: Picture): string | null {
  const canvas = document.createElement("canvas");
  canvas.width = CELLS;
  canvas.height = CELLS;
  const ctx = canvas.getContext?.("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(CELLS, CELLS);
  spot.light.forEach((value, p) => {
    const colour = onScreen(SHADE.map((shade, k) => shade + (SUNLIGHT[k] * value) / spot.peak));
    for (let k = 0; k < 3; k += 1) image.data[4 * p + k] = Math.round(255 * colour[k]);
    image.data[4 * p + 3] = 255;
  });
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

/** The spot's drawing in its own units: the screen's square at the right, the Sun and the hole at the left. */
const SPOT = { width: 360, height: 288, x: 122, y: 10, side: 228, left: 58, sun: 30, hole: 44 } as const;
const RULER_MM = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500] as const;

/** The Sun as it stands in the sky, the Moon coming from above. */
function Sky({ covered }: { covered: number }) {
  const hue = useChartHue();
  const clip = useId().replace(/[^\w-]/g, "");
  const { left: x, sun: r } = SPOT;
  const y = 48;
  return (
    <>
      <clipPath id={clip}>
        <circle cx={x} cy={y} r={r} />
      </clipPath>
      <circle cx={x} cy={y} r={r} fill={hue(SUN)} data-testid="sun" />
      {covered > 0 && (
        <circle
          cx={x}
          cy={y - 2 * r * (1 - covered)}
          r={r}
          fill="var(--bg-surface-2)"
          clipPath={`url(#${clip})`}
          data-testid="moon"
        />
      )}
      <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeOpacity={0.6} />
    </>
  );
}

/** The Sun in the sky, the hole, and the spot on the screen with the widths of both dashed round its middle. */
export function SpotView({ setup, shown, spot }: { setup: Setup; shown: PinholeFigures; spot: Picture }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { shape, hole_mm, distance_m, covered } = setup;
  const url = useMemo(() => paint(spot), [spot]);
  const per = SPOT.side / (2 * spot.half_mm);
  const [cx, cy] = [SPOT.x + SPOT.side / 2, SPOT.y + SPOT.side / 2];
  const ruler = RULER_MM.filter((mm) => mm <= spot.half_mm).at(-1) ?? RULER_MM[0];
  const s = (key: string, values?: Record<string, string>) => t(`experiments.pinhole.scene.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${SPOT.width} ${SPOT.height}`}
      role="img"
      aria-label={t("experiments.pinhole.view_spot")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Sky covered={covered} />
      <text x={SPOT.left} y={98} fontSize={13} textAnchor="middle" className="fill-current">
        {s("sun")}
      </text>
      <path
        d={holePath(shape, SPOT.left, 152, SPOT.hole)}
        fill="none"
        stroke={hue(HOLE)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <text x={SPOT.left} y={194} fontSize={13} textAnchor="middle" className="fill-current">
        {s("hole", { size: lengthText(hole_mm, locale) })}
      </text>
      <text x={SPOT.left} y={226} fontSize={13} textAnchor="middle" className="fill-current">
        {s("away")}
      </text>
      <text x={SPOT.left} y={243} fontSize={13} textAnchor="middle" className="fill-current">
        {`${formatNumber(distance_m, distance_m < 9.995 ? 2 : 1, locale)}\u00a0m`}
      </text>
      <rect x={SPOT.x} y={SPOT.y} width={SPOT.side} height={SPOT.side} fill="#262b3a" />
      {url && (
        <image
          href={url}
          x={SPOT.x}
          y={SPOT.y}
          width={SPOT.side}
          height={SPOT.side}
          preserveAspectRatio="none"
          data-testid="spot"
        />
      )}
      <circle
        cx={cx}
        cy={cy}
        r={(per * shown.sun_mm) / 2}
        fill="none"
        stroke={hue(SUN)}
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <path
        d={holePath(shape, cx, cy, per * hole_mm)}
        fill="none"
        stroke={hue(HOLE)}
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <path
        d={`M${cx - (per * ruler) / 2},251 v8 m0,-4 h${per * ruler} m0,-4 v8`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={cx} y={277} fontSize={13} textAnchor="middle" className="fill-current">
        {ruler < 10 ? `${formatNumber(ruler, ruler < 1 ? 1 : 0, locale)}\u00a0mm` : `${ruler / 10}\u00a0cm`}
      </text>
    </svg>
  );
}

const CHART = { width: 360, height: 236, left: 54, right: 348, top: 12, bottom: 206 } as const;
/** The widths the chart spans, mm. */
const WIDTHS_MM = [0.1, 2000] as const;
const TICKS_MM = [
  [0.1, 0.1, "mm"],
  [1, 1, "mm"],
  [10, 1, "cm"],
  [100, 10, "cm"],
  [1000, 1, "m"],
] as const;

const share = (value: number, [low, high]: readonly [number, number]) => Math.log(value / low) / Math.log(high / low);
const acrossAt = (metres: number) => CHART.left + (CHART.right - CHART.left) * share(metres, DISTANCE_M);
const downAt = (mm: number) => CHART.bottom - (CHART.bottom - CHART.top) * share(mm, WIDTHS_MM);

/** How wide the hole, the Sun's picture and the light's spreading are at every distance, both scales in powers of ten. */
export function WidthsChart({ setup, shown }: { setup: Setup; shown: PinholeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId().replace(/[^\w-]/g, "");
  const ends = DISTANCE_M.map((distance_m) => figures({ ...setup, distance_m }));
  const line = (of: (f: PinholeFigures) => number) =>
    `M${CHART.left},${downAt(of(ends[0]))} L${CHART.right},${downAt(of(ends[1]))}`;
  const lines: [key: string, colour: string, of: (f: PinholeFigures) => number][] = [
    ["sun", hue(SUN), (f) => f.sun_mm],
    ["hole", hue(HOLE), () => setup.hole_mm],
    ["spread", hue(SPREAD), (f) => f.spread_mm],
  ];
  const now = acrossAt(setup.distance_m);
  return (
    <>
      <svg
        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
        role="img"
        aria-label={t("experiments.pinhole.view_widths")}
        data-no-dock
        className={`${VIEW_FRAME} ${STAGE.wide}`}
      >
        <clipPath id={clip}>
          <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.bottom - CHART.top} />
        </clipPath>
        {TICKS_MM.map(([mm, value, unit]) => (
          <g key={mm}>
            <path d={`M${CHART.left},${downAt(mm)} H${CHART.right}`} stroke="currentColor" strokeOpacity={0.2} />
            <text x={CHART.left - 6} y={downAt(mm) + 4} fontSize={12} textAnchor="end" className="fill-current">
              {`${formatNumber(value, value < 1 ? 1 : 0, locale)}\u00a0${unit}`}
            </text>
          </g>
        ))}
        {[0.1, 1, 10].map((metres) => (
          <g key={metres}>
            <path d={`M${acrossAt(metres)},${CHART.top} V${CHART.bottom}`} stroke="currentColor" strokeOpacity={0.2} />
            <text x={acrossAt(metres)} y={225} fontSize={12} textAnchor="middle" className="fill-current">
              {`${formatNumber(metres, metres < 1 ? 1 : 0, locale)}\u00a0m`}
            </text>
          </g>
        ))}
        <path d={`M${now},${CHART.top} V${CHART.bottom}`} stroke="currentColor" strokeDasharray="3 3" />
        <g clipPath={`url(#${clip})`}>
          {lines.map(([key, colour, of]) => (
            <g key={key}>
              <path d={line(of)} fill="none" stroke={colour} strokeWidth={2.5} />
              <circle cx={now} cy={downAt(of(shown))} r={4.5} fill={colour} stroke="var(--bg-surface-2)" />
            </g>
          ))}
        </g>
      </svg>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
        {lines.map(([key, colour]) => (
          <li key={key} className="flex items-center gap-1.5">
            <span aria-hidden className="h-1 w-4 rounded-full" style={{ background: colour }} />
            {t(`experiments.pinhole.chart.${key}`)}
          </li>
        ))}
      </ul>
    </>
  );
}

const DISCS = { width: 360, height: 150, y: 66, words: 138, onEachSide: 6 } as const;
/** Near, as wide as each other, far: the middle of each picture, the hole's width and the Sun's. */
const STAGES = [
  ["near", 60, 64, 18],
  ["even", 180, 40, 40],
  ["far", 300, 18, 72],
] as const;

/** Why the hole's shape is lost: from every point of its edge a round Sun, at three distances. */
export function DiscsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${DISCS.width} ${DISCS.height}`}
      role="img"
      aria-label={t("experiments.pinhole.view_discs")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {STAGES.map(([key, x, hole, sun]) => {
        const corners = [90, 210, 330].map((deg) => {
          const r = hole / Math.sqrt(3);
          return [x + r * Math.cos(deg * RAD), DISCS.y - r * Math.sin(deg * RAD)] as const;
        });
        const points = corners.flatMap(([ax, ay], side) => {
          const [bx, by] = corners[(side + 1) % 3];
          return Array.from({ length: DISCS.onEachSide }, (_, k) => {
            const along = k / DISCS.onEachSide;
            return [ax + (bx - ax) * along, ay + (by - ay) * along] as const;
          });
        });
        return (
          <g key={key}>
            {points.map(([px, py]) => (
              <circle
                key={`${px},${py}`}
                cx={px}
                cy={py}
                r={sun / 2}
                fill={hue(SUN)}
                fillOpacity={0.08}
                stroke={hue(SUN)}
                strokeOpacity={0.7}
              />
            ))}
            <path d={holePath("triangle", x, DISCS.y, hole)} fill="none" stroke={hue(HOLE)} strokeWidth={2.5} />
            <text x={x} y={DISCS.words} fontSize={12} textAnchor="middle" className="fill-current">
              {t(`experiments.pinhole.discs.${key}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
