/**
 * The drawings of the page about single electrons: `FilmView` (the dots), `SetupView`
 * (source, slits, film), `ChanceChart` (the dots counted against the theory) and
 * `TrickView` (one slit after the other against both at once).
 *
 * Apart from `electrons-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `electrons-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/electrons.ts`).
 */

import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CELLS, chances, HALF_MM, isBright, land, type Setup } from "./simulate/electrons";
import { STAGE, VIEW_FRAME } from "./stage";

const WAVE_HUE = 2;
const COUNT_HUE = 4;
const OTHER_HUE = 1;

/** The film in the canvas's pixels: 2 mm across and 1 mm up. */
const FILM = { width: 1120, height: 560, ground: "#0b1120", dot: "#dbeafe", latest: "#fbbf24" };
/** The trick's two slits on the dark film, as bright in the light theme as in the dark one. */
const SLIT_DOTS = ["#60a5fa", "#f87171"];
/** How big and how opaque a dot is, by how many there are: few must be seen one by one,
 *  many must not run into a white field. */
const DOTS = [
  { upTo: 150, size: 11, alpha: 1 },
  { upTo: 5000, size: 6, alpha: 0.85 },
  { upTo: 30_000, size: 3.4, alpha: 0.55 },
  { upTo: Infinity, size: 2.4, alpha: 0.42 },
];
/** The bars of the count across the film. */
export const BARS = 100;

/** The dots of one film, in the batches they came in. */
export type Batches = readonly Float64Array[];

function paint(ctx: CanvasRenderingContext2D, batches: Batches, from: number, size: number, colour: string): void {
  ctx.fillStyle = colour;
  for (let b = from; b < batches.length; b++) {
    const dots = batches[b];
    for (let i = 0; i < dots.length; i += 2) {
      const x = ((dots[i] + HALF_MM) / (2 * HALF_MM)) * FILM.width;
      ctx.fillRect(x - size / 2, (1 - dots[i + 1]) * FILM.height - size / 2, size, size);
    }
  }
}

/**
 * The film from the front, a bright dot for every electron, the newest in another
 * colour while they are few. A film that only grew is painted on; another setup, or
 * dots of another size, paint it anew.
 */
export function FilmView({ batches, count }: { batches: Batches; count: number }) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const painted = useRef<{ batches: Batches; look: number }>({ batches: [], look: -1 });
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    const look = DOTS.findIndex(({ upTo }) => count <= upTo);
    const { size, alpha } = DOTS[look];
    const before = painted.current;
    const grew =
      look === before.look &&
      look > 0 &&
      before.batches.length > 0 &&
      batches[before.batches.length - 1] === before.batches[before.batches.length - 1];
    if (!grew) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = FILM.ground;
      ctx.fillRect(0, 0, FILM.width, FILM.height);
    }
    ctx.globalAlpha = alpha;
    paint(ctx, batches, grew ? before.batches.length : 0, size, FILM.dot);
    const last = batches[batches.length - 1];
    if (look === 0 && last) paint(ctx, [last.slice(-2)], 0, 1.7 * size, FILM.latest);
    painted.current = { batches, look };
  }, [batches, count]);
  return (
    <canvas
      ref={canvas}
      width={FILM.width}
      height={FILM.height}
      role="img"
      aria-label={t("experiments.electrons.view_film")}
      className={`object-contain ${VIEW_FRAME} ${STAGE.wide}`}
    />
  );
}

/** The setup in its own units: the source, the plate and the film from left to right. */
const SCENE = {
  ...{ width: 380, height: 216, middle: 104, source: 40, plate: 150, film: 300 },
  ...{ gap: 13, reach: 78, arcs: 8 },
};

/** The plate with its two slits, a shut one filled in; as far apart in the drawing as set. */
function Plate({ setup, half }: { setup: Setup; half: number }) {
  const { middle, plate, gap, reach } = SCENE;
  const pieces = [
    [middle - reach, middle - half - gap / 2],
    [middle - half + gap / 2, middle + half - gap / 2],
    [middle + half + gap / 2, middle + reach],
  ];
  return (
    <>
      {pieces.map(([from, to]) => (
        <rect key={from} x={plate - 4} y={from} width={8} height={to - from} className="fill-current" />
      ))}
      {setup.slits === "one" && (
        <rect
          x={plate - 4}
          y={middle + half - gap / 2}
          width={8}
          height={gap}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
        />
      )}
    </>
  );
}

/**
 * Seen from above and not to scale: the source, the plate with its slits, the arcs of the
 * wave the theory adds up, and the film with the chance of a dot at each place beside
 * it. The watcher stands at the slits as soon as it can tell anything of the way.
 */
export function SetupView({ setup, found }: { setup: Setup; found: Float64Array }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.electrons.scene.${key}`, o);
  const { width, height, middle, source, plate, film, reach, arcs } = SCENE;
  const half = 10 + (setup.spacing_nm - 150) / 25;
  const most = 2.05 / CELLS;
  const curve = Array.from({ length: CELLS / 8 }, (_, k) => {
    const y = middle - reach + ((8 * k + 4) / CELLS) * 2 * reach;
    return `${(film + 5 + (found[8 * k + 4] / most) * 26).toFixed(1)},${y.toFixed(1)}`;
  });
  const slits = setup.slits === "both" ? [-half, half] : [-half];
  const watched = setup.slits === "both" && setup.known > 0;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.electrons.view_setup")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {slits.map((at) =>
        Array.from({ length: arcs }, (_, k) => {
          const r = 14 * (k + 1);
          // Each arc ends where the film does, short of the words above and below.
          const wide = Math.min(1, Math.asin(Math.min(1, (reach - half) / r)));
          const [dx, dy] = [r * Math.cos(wide), r * Math.sin(wide)];
          return (
            <path
              key={`${at}:${k}`}
              d={`M${plate + 4 + dx},${middle + at - dy} A${r},${r} 0 0 1 ${plate + 4 + dx},${middle + at + dy}`}
              fill="none"
              stroke={hue(WAVE_HUE)}
              strokeOpacity={0.45}
              strokeWidth={1.4}
            />
          );
        }),
      )}
      <circle cx={source} cy={middle} r={9} fill={hue(COUNT_HUE)} />
      <line x1={source + 16} y1={middle} x2={plate - 14} y2={middle} stroke="currentColor" strokeDasharray="2 6" />
      <Plate setup={setup} half={half} />
      <rect x={film - 3} y={middle - reach} width={5} height={2 * reach} fill={FILM.ground} stroke="currentColor" />
      <polyline points={curve.join(" ")} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={1.8} />
      {watched && (
        <g stroke={hue(OTHER_HUE)} strokeWidth={2} fill="none">
          <path d={`M${plate - 30},${middle} q11,-12 22,0 q-11,12 -22,0 Z`} className="fill-surface-2" />
          <circle cx={plate - 19} cy={middle} r={3} fill={hue(OTHER_HUE)} />
        </g>
      )}
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={source + 8} y={middle + 27}>
          {s("source")}
        </text>
        <text x={plate} y={16}>
          {s("slits", { nm: formatNumber(setup.spacing_nm, 0, locale) })}
        </text>
        <text x={film + 14} y={16}>
          {s("film")}
        </text>
        {watched && (
          <text x={plate - 48} y={middle - 16} fill={hue(OTHER_HUE)}>
            {s("watcher")}
          </text>
        )}
        <text x={(plate + film) / 2} y={height - 8}>
          {s("way")}
        </text>
      </g>
      <line x1={plate + 6} y1={height - 24} x2={film - 5} y2={height - 24} stroke="currentColor" strokeOpacity={0.5} />
    </svg>
  );
}

/** The count's frame in its own units, its ends the film's. */
const CHART = { width: 560, height: 190, top: 12, base: 156 };

/**
 * The dots counted in a hundred bars across the film, as shares of all, and the line the
 * theory gives for the same bars. Both share one scale, so a few dots stand high above
 * the line and many settle on it.
 */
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
      aria-label={t("experiments.electrons.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path
        d={shares.map((s, b) => (s > 0 ? `M${b * bar},${base}V${y(s).toFixed(1)}h${bar}V${base}Z` : "")).join("")}
        fill={hue(COUNT_HUE)}
        fillOpacity={0.6}
      />
      <polyline points={line} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={2.4} />
      <line x1={0} y1={base} x2={width} y2={base} stroke="currentColor" />
      {[-0.5, 0, 0.5].map((mm) => {
        const x = ((mm + HALF_MM) / (2 * HALF_MM)) * width;
        return (
          <g key={mm}>
            <line x1={x} y1={base} x2={x} y2={base + 5} stroke="currentColor" />
            <text x={x} y={base + 20} fontSize={13} textAnchor="middle" className="fill-current">
              {`${formatNumber(mm, mm === 0 ? 0 : 1, locale)} mm`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The trick's drawing: two films one above the other, a strip under each that marks the dark halves. */
const TRICK = { width: 360, height: 250, film: 74, tops: [22, 152], strip: 6, each: 1000 };

/** The dark halves across the film, each from its start to its end in mm. */
function darkHalves(setup: Setup): [number, number][] {
  const halves: [number, number][] = [];
  const steps = 720;
  for (let k = 0; k < steps; k++) {
    const from = -HALF_MM + (2 * HALF_MM * k) / steps;
    const to = -HALF_MM + (2 * HALF_MM * (k + 1)) / steps;
    if (isBright(setup, (from + to) / 2)) continue;
    const last = halves[halves.length - 1];
    if (last && last[1] === from) last[1] = to;
    else halves.push([from, to]);
  }
  return halves;
}

/** So many dots as one path of points, `top` the film's upper edge; and how many lie in the dark halves. */
function useDots(setup: Setup, seed: number, count: number, top: number) {
  return useMemo(() => {
    const dots = land(chances(setup), seed, 0, count);
    let [d, dark] = ["", 0];
    for (let i = 0; i < dots.length; i += 2) {
      const x = ((dots[i] + HALF_MM) / (2 * HALF_MM)) * TRICK.width;
      d += `M${x.toFixed(1)} ${(top + (1 - dots[i + 1]) * TRICK.film).toFixed(1)}h0`;
      if (!isBright(setup, dots[i])) dark += 1;
    }
    return { d, dark };
  }, [setup, seed, count, top]);
}

const BOTH: Setup = { volts: 600, spacing_nm: 272, known: 0, slits: "both" };
const ONE: Setup = { ...BOTH, slits: "one" };

/**
 * A thousand electrons through one slit and a thousand through the other, one film
 * after the other laid on top of each other; under it two thousand with both open. The
 * strips mark the dark halves, and beside them stands how many landed there.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height, film, tops, strip, each } = TRICK;
  const left = useDots(ONE, 1989, each, tops[0]);
  const right = useDots(ONE, 1990, each, tops[0]);
  const both = useDots(BOTH, 1991, 2 * each, tops[1]);
  const halves = darkHalves(BOTH);
  const rows = [
    { key: "apart", dark: left.dark + right.dark, paths: [left.d, right.d] },
    { key: "both", dark: both.dark, paths: [both.d] },
  ];
  const n = (value: number) => formatNumber(value, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.electrons.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, dark, paths }, row) => (
        <g key={key}>
          <text x={6} y={tops[row] - 7} fontSize={12} className="fill-current">
            {t(`experiments.electrons.trick.${key}`, { each: n(each), all: n(2 * each) })}
          </text>
          <rect x={0} y={tops[row]} width={width} height={film} fill={FILM.ground} />
          {paths.map((d, i) => (
            <path
              key={i}
              d={d}
              stroke={row === 1 ? FILM.dot : SLIT_DOTS[i]}
              strokeWidth={1.7}
              strokeLinecap="round"
              strokeOpacity={0.9}
            />
          ))}
          {halves.map(([from, to]) => (
            <rect
              key={from}
              x={((from + HALF_MM) / (2 * HALF_MM)) * width}
              y={tops[row] + film + 2}
              width={((to - from) / (2 * HALF_MM)) * width}
              height={strip}
              className="fill-current"
            />
          ))}
          <text x={6} y={tops[row] + film + strip + 15} fontSize={12} className="fill-current">
            {t("experiments.electrons.trick.dark", { n: n(dark) })}
          </text>
        </g>
      ))}
    </svg>
  );
}
