/**
 * The drawings of the page of the Mandelbrot set: `MapView` (which place flies off in which round), `PlaneView` (the way of `z` for
 * the one place, over the starts that stay) and `NearChart` (three places ever closer to one on the edge).
 *
 * Apart from `mandelbrot-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every round and every place drawn is the
 * port's (`simulate/mandelbrot.ts`); here are only the scale and the colours.
 */

import { useEffect, useMemo, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COLUMNS,
  FAR,
  julia,
  JULIA_WIDTH,
  orbit,
  picture,
  TALL,
  widthOf,
  type Point,
  type Setup,
} from "./simulate/mandelbrot";
import { STAGE, VIEW_FRAME } from "./stage";

/** Both pictures in their own units: a unit a picture point of the map. */
const VIEW = { width: COLUMNS, height: COLUMNS * TALL } as const;
/** So many picture points across the map while the hand still moves, and the other plane's. */
const COARSE = 100;
const STARTS = 200;
/** How long the hand must rest before the map is worked out in full, ms. */
const REST_MS = 140;

type Colour = readonly [number, number, number];
/** The rounds' colours in turn, the same in light and dark: after `LAP` rounds they begin again. Black is kept for what stays. */
const LAP = 42;
const COLOURS: readonly Colour[] = [
  [12, 20, 60],
  [32, 82, 160],
  [110, 185, 225],
  [250, 248, 225],
  [250, 190, 60],
  [190, 75, 30],
  [75, 20, 60],
];
const BLACK: Colour = [0, 0, 0];

function colourOf(round: number | null): Colour {
  if (round === null) return BLACK;
  const along = ((round % LAP) / LAP) * COLOURS.length;
  const from = Math.floor(along);
  const next = COLOURS[(from + 1) % COLOURS.length];
  const part = (k: 0 | 1 | 2) => Math.round(COLOURS[from][k] + (along - from) * (next[k] - COLOURS[from][k]));
  return [part(0), part(1), part(2)];
}

/** A picture so many points wide as an image; none where nothing can be drawn (a test's page). */
function painted(columns: number, roundsFor: (columns: number, rows: number) => (number | null)[]): string | undefined {
  const rows = columns * TALL;
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [columns, rows];
  const ctx = canvas.getContext?.("2d");
  if (!ctx) return undefined;
  const image = ctx.createImageData(columns, rows);
  roundsFor(columns, rows).forEach((round, k) => image.data.set([...colourOf(round), 255], 4 * k));
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

/** The map as an image: coarse at once, in full once the hand rests, since a full one can take a third of a second. */
function useMapImage({ at_re, at_im, zeros, limit }: Setup): string | undefined {
  const [href, setHref] = useState<string>();
  useEffect(() => {
    const paint = (columns: number) => () =>
      setHref(
        painted(columns, (across, rows) =>
          picture({ re: 0, im: 0, at_re, at_im, zeros, limit, shown: 0 }, across, rows),
        ),
      );
    const timers = [setTimeout(paint(COARSE), 0), setTimeout(paint(COLUMNS), REST_MS)];
    return () => timers.forEach(clearTimeout);
  }, [at_re, at_im, zeros, limit]);
  return href;
}

/** The map of places: colour says in which round a place flies off, black that it is still there. The ring is the reader's place. */
export function MapView({ setup, marked, onPick }: { setup: Setup; marked: boolean; onPick?: (place: Point) => void }) {
  const { t } = useTranslation();
  const href = useMapImage(setup);
  const width = widthOf(setup.zeros);
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const spot = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!spot) return;
    // A hair inside the edge: a place on it could count as off the map by rounding, and the map would follow the hand.
    const along = (value: number, size: number) => Math.min(0.999, Math.max(0.001, value / size)) - 0.5;
    onPick?.([
      setup.at_re + along(spot[0], VIEW.width) * width,
      setup.at_im - along(spot[1], VIEW.height) * TALL * width,
    ]);
  };
  const x = VIEW.width * (0.5 + (setup.re - setup.at_re) / width);
  const y = VIEW.height / 2 - (VIEW.width * (setup.im - setup.at_im)) / width;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.mandelbrot.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onPick ? "cursor-crosshair touch-none" : ""}`}
      onPointerDown={(e) => {
        if (!onPick) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        pick(e);
      }}
      onPointerMove={(e) => {
        if (onPick && e.buttons > 0) pick(e);
      }}
    >
      {href && <image href={href} width={VIEW.width} height={VIEW.height} style={{ imageRendering: "pixelated" }} />}
      {marked && (
        <g data-testid="place" fill="none" pointerEvents="none">
          <circle cx={x} cy={y} r={8} stroke="#000000" strokeWidth={5} />
          <circle cx={x} cy={y} r={8} stroke="#ffffff" strokeWidth={2.5} />
        </g>
      )}
    </svg>
  );
}

const SCALE = VIEW.width / JULIA_WIDTH;
const onPlane = ([x, y]: Point): Point => [VIEW.width / 2 + SCALE * x, VIEW.height / 2 - SCALE * y];

/** The plane of `z`: its way from naught, round by round, over the starts that stay (black); the dashed ring is 2 from naught. */
export function PlaneView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const { re, im } = setup;
  const href = useMemo(
    () =>
      painted(STARTS, (across, rows) =>
        julia({ re, im, at_re: 0, at_im: 0, zeros: 0, limit: 10, shown: 0 }, across, rows),
      ),
    [re, im],
  );
  const way = orbit(setup).map(onPlane);
  const line = `M${way.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;
  const [first, last] = [way[0], way[way.length - 1]];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.mandelbrot.view_plane")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {href && <image href={href} width={VIEW.width} height={VIEW.height} />}
      <circle
        cx={first[0]}
        cy={first[1]}
        r={FAR * SCALE}
        fill="none"
        stroke="#ffffff"
        strokeWidth={1.5}
        strokeDasharray="6 5"
      />
      <g fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d={line} stroke="#000000" strokeWidth={4} strokeOpacity={0.7} />
        <path data-testid="way" d={line} stroke="#ffffff" strokeWidth={1.6} />
      </g>
      {way.slice(1, -1).map(([x, y], n) => (
        <circle key={n} cx={x} cy={y} r={2.6} fill="#ffffff" stroke="#000000" strokeWidth={0.8} />
      ))}
      <circle cx={first[0]} cy={first[1]} r={5} fill="#000000" stroke="#ffffff" strokeWidth={2} />
      {way.length > 1 && <circle cx={last[0]} cy={last[1]} r={6.5} fill="#f59e0b" stroke="#000000" strokeWidth={1.5} />}
    </svg>
  );
}

const CHART = {
  width: 400,
  height: 240,
  left: 30,
  right: 388,
  top: 44,
  foot: 200,
  rounds: 30,
  tall: 2.5,
  words: 14,
} as const;
/** How far each place lies beside the one on the edge, in noughts after the point; its label's exponent, and its colour. */
const BESIDE = [
  { noughts: 3, power: "10⁻³", hue: 0 },
  { noughts: 6, power: "10⁻⁶", hue: 1 },
  { noughts: 9, power: "10⁻⁹", hue: 2 },
] as const;
const chartX = (round: number) => CHART.left + (round / CHART.rounds) * (CHART.right - CHART.left);
const chartY = (far: number) => CHART.foot - (far / CHART.tall) * (CHART.foot - CHART.top);

/** `z`'s distance from naught, round by round: at the place `i` on the edge (dashed), and at three places ever closer beside it. */
export function NearChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lines = useMemo(() => {
    const far = (re: number) =>
      orbit({ re, im: 1, at_re: 0, at_im: 0, zeros: 0, limit: 10, shown: CHART.rounds }).map(([x, y]) =>
        Math.hypot(x, y),
      );
    return { edge: far(0), beside: BESIDE.map((one) => ({ ...one, far: far(10 ** -one.noughts) })) };
  }, []);
  const pathOf = (far: readonly number[]) =>
    `M${far.map((value, round) => `${chartX(round).toFixed(1)} ${chartY(value).toFixed(1)}`).join("L")}`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.mandelbrot.view_near")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id="mandelbrot-near">
        <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.foot - CHART.top} />
      </clipPath>
      <g fontSize={CHART.words} className="fill-current">
        <text x={CHART.left} y={16}>
          {t("experiments.mandelbrot.near.far")}
        </text>
        {[0, 1, FAR].map((far) => (
          <g key={far}>
            <path
              d={`M${CHART.left} ${chartY(far)}H${CHART.right}`}
              stroke="currentColor"
              strokeOpacity={far === FAR ? 0.8 : 0.25}
            />
            <text x={CHART.left - 8} y={chartY(far) + 5} textAnchor="end">
              {formatNumber(far, 0, locale)}
            </text>
          </g>
        ))}
        {[0, 10, 20, 30].map((round) => (
          <text key={round} x={chartX(round)} y={CHART.foot + 17} textAnchor="middle">
            {formatNumber(round, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {t("experiments.mandelbrot.near.round")}
        </text>
      </g>
      <g clipPath="url(#mandelbrot-near)" fill="none" strokeLinejoin="round">
        {[...lines.beside].reverse().map((one) => (
          <path key={one.noughts} data-testid="beside" d={pathOf(one.far)} stroke={hue(one.hue)} strokeWidth={2.5} />
        ))}
        <path d={pathOf(lines.edge)} stroke="currentColor" strokeWidth={1.2} strokeDasharray="4 4" />
      </g>
      {lines.beside.map((one) => (
        <text
          key={one.noughts}
          x={chartX(one.far.length - 1.5)}
          y={CHART.top - 7}
          fontSize={CHART.words}
          fontWeight={700}
          textAnchor="middle"
          fill={hue(one.hue)}
        >
          {one.power}
        </text>
      ))}
    </svg>
  );
}
