/**
 * The drawings of the page "Four atoms of silver": `FilmView`, `CurveChart`, `TrickView`.
 *
 * Apart from `darkroom-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `darkroom-sections.tsx` the text below it, and this file the drawings. Every grain and every number
 * drawn is the port's (`simulate/darkroom.ts`); the picture, a moon over a house, is this file's own.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { density, developable, grains, LIGHT_UM2, WALL, type DarkroomFigures, type Film } from "./simulate/darkroom";
import { STAGE, VIEW_FRAME } from "./stage";

/** What the reader looks at: the film before the developer, the negative, or the print made of it. */
export type Stage = "latent" | "negative" | "print";

/** The scene in its own units: the picture (48 by 32 µm, seven units a micrometre) and the magnifier's grains. */
const SCENE = { width: 560, height: 260, x: 10, y: 26, unit: 7 } as const;
const PICTURE_UM = { wide: 48, high: 32 } as const;
const LENS = { x: 360, y: 26, cell: 38, columns: 5, rows: 4 } as const;
/** The moon, in the picture's heights: its middle and radius. The magnifier looks at its right edge. */
const MOON = { x: 1.02, y: 0.28, r: 0.17 } as const;
/** Silver bromide is pale yellow; developed silver black; clear film and paper nearly white. As they are, in light and dark. */
const COLOURS = { bromide: "#ddd5b0", silver: "#1b1b1f", clear: "#f4f1e8", line: "#8d8566", few: "#8d8566" } as const;
const CURVE_HUE = 2;
const OTHER_HUE = 4;

/** How bright the picture is at `u`, `v` (in its heights, from the top left), over the moon. */
function toneAt(u: number, v: number): number {
  if ((u - MOON.x) ** 2 + (v - MOON.y) ** 2 < MOON.r ** 2) return 1;
  const lamp = u > 0.27 && u < 0.38 && v > 0.63 && v < 0.75;
  if (lamp) return 1;
  if (u > 0.47 && u < 0.56 && v > 0.67 && v < 0.88) return 0.04;
  if (u > 0.18 && u < 0.62 && v >= 0.55 && v < 0.88) return WALL;
  if (v > 0.33 && v < 0.55 && Math.abs(u - 0.4) < 0.3 * ((v - 0.33) / 0.22)) return 0.05;
  if (v >= 0.88) return 0.1;
  if (v > 0.74 - 0.05 * Math.sin(5 * u)) return 0.04;
  // The sky, brighter towards the hills, in steps, so that the grains share a few tones.
  return 0.16 + 0.02 * Math.floor(8 * v);
}

/** The film's grid of grains under the picture, and where the magnifier's piece of it begins. */
function gridOf(grainUm: number) {
  const columns = Math.round(PICTURE_UM.wide / grainUm);
  const rows = Math.round(PICTURE_UM.high / grainUm);
  const tones: number[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      tones.push(toneAt((1.5 * (column + 0.5)) / columns, (row + 0.5) / rows));
    }
  }
  const lens = {
    column: Math.round(((MOON.x + MOON.r) / 1.5) * columns) - 2,
    row: Math.round(MOON.y * rows) - LENS.rows / 2,
  };
  return { columns, rows, tones, lens };
}

/** When in the developing a grain turns black, naught to one: scattered, the same for every draw. */
const turnOf = (index: number) => ((index + 1) * 0.6180339887498949) % 1;

/** One grain under the magnifier: its silver atoms as a speck, or the whole grain once it is developed. */
function LensGrain({
  x,
  y,
  atoms,
  enough,
  black,
  latent,
}: {
  x: number;
  y: number;
  atoms: number;
  enough: boolean;
  black: boolean;
  latent: boolean;
}) {
  const { cell } = LENS;
  const fill = black ? COLOURS.silver : latent ? COLOURS.bromide : COLOURS.clear;
  const strong = latent && enough;
  return (
    <g>
      <rect
        x={x + 2}
        y={y + 2}
        width={cell - 4}
        height={cell - 4}
        fill={fill}
        stroke={strong ? COLOURS.silver : COLOURS.line}
        strokeWidth={strong ? 2.5 : 1}
      />
      {latent &&
        !black &&
        Array.from({ length: atoms }, (_, k) => {
          const r = 3.7 * Math.sqrt(k + 0.4);
          const a = k * 2.399963229728653;
          return (
            <circle
              key={k}
              cx={x + cell / 2 + r * Math.cos(a)}
              cy={y + cell / 2 + r * Math.sin(a)}
              r={2.7}
              fill={enough ? COLOURS.silver : COLOURS.few}
            />
          );
        })}
    </g>
  );
}

/** The picture's black grains as one path. */
function blackPath(columns: number, rows: number, black: readonly boolean[]) {
  const w = (PICTURE_UM.wide * SCENE.unit) / columns;
  const h = (PICTURE_UM.high * SCENE.unit) / rows;
  const [wide, high] = [w.toFixed(2), h.toFixed(2)];
  const parts: string[] = [];
  black.forEach((is, i) => {
    if (!is) return;
    const x = SCENE.x + (i % columns) * w;
    const y = SCENE.y + Math.floor(i / columns) * h;
    parts.push(`M${x.toFixed(2)},${y.toFixed(2)}h${wide}v${high}h-${wide}z`);
  });
  return parts.join("");
}

/**
 * The tiny piece of film, 48 by 32 micrometres, and beside it a few of its grains at the moon's edge, magnified:
 * undeveloped the picture is an even pale yellow and only the magnifier finds the silver atoms; in the developer the
 * grains with enough of them turn black (`developed`, naught to one, is how far it has got); on the print, light
 * through that negative has done the same once more.
 */
export function FilmView({ film, stage, developed }: { film: Film; stage: Stage; developed: number }) {
  const { t } = useTranslation();
  const v = (key: string) => t(`experiments.darkroom.view.${key}`);
  const { columns, rows, tones, lens } = useMemo(() => gridOf(film.grain_um), [film.grain_um]);
  const atoms = useMemo(() => grains(film, tones, stage === "print"), [film, tones, stage]);
  const done = stage === "latent" ? 0 : developed;
  const black = atoms.map((k, i) => k >= film.threshold && turnOf(i) < done);
  // Until the developer is through, the grains it has not reached are still silver bromide with their specks.
  const latent = done < 1;
  const unit = (PICTURE_UM.wide * SCENE.unit) / columns;
  const high = (PICTURE_UM.high * SCENE.unit) / rows;
  const frame = {
    x: SCENE.x + lens.column * unit,
    y: SCENE.y + lens.row * high,
    width: LENS.columns * unit,
    height: LENS.rows * high,
  };
  const cells = Array.from({ length: LENS.columns * LENS.rows }, (_, k) => k);
  const bottom = LENS.y + LENS.rows * LENS.cell;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={v("film")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={SCENE.x}
        y={SCENE.y}
        width={PICTURE_UM.wide * SCENE.unit}
        height={PICTURE_UM.high * SCENE.unit}
        fill={latent ? COLOURS.bromide : COLOURS.clear}
      />
      <path d={blackPath(columns, rows, black)} fill={COLOURS.silver} />
      <rect {...frame} fill="none" stroke="#d9480f" strokeWidth={2} />
      <line x1={frame.x + frame.width} y1={frame.y} x2={LENS.x} y2={LENS.y} stroke="#d9480f" />
      <line
        x1={frame.x + frame.width}
        y1={frame.y + frame.height}
        x2={LENS.x}
        y2={bottom}
        stroke="#d9480f"
        strokeOpacity={0.6}
      />
      {cells.map((k) => {
        const column = k % LENS.columns;
        const row = Math.floor(k / LENS.columns);
        const i = (lens.row + row) * columns + lens.column + column;
        return (
          <LensGrain
            key={k}
            x={LENS.x + column * LENS.cell}
            y={LENS.y + row * LENS.cell}
            atoms={atoms[i]}
            enough={atoms[i] >= film.threshold}
            black={black[i]}
            latent={latent}
          />
        );
      })}
      <rect
        x={LENS.x}
        y={LENS.y}
        width={LENS.columns * LENS.cell}
        height={LENS.rows * LENS.cell}
        fill="none"
        stroke="#d9480f"
        strokeWidth={2}
      />
      <text x={SCENE.x} y={18} fontSize={13} className="fill-current">
        {v(stage)}
      </text>
      <text x={LENS.x} y={18} fontSize={13} className="fill-current">
        {v("lens")}
      </text>
      <text x={LENS.x} y={bottom + 24} fontSize={13} className="fill-current">
        {v("size")}
      </text>
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 180, left: 30, right: 308, base: 146, top: 24 } as const;

/** A place on a logarithmic axis from `low` to `high`. */
const logX = (v: number, low: number, high: number) =>
  CHART.left + (Math.log(v / low) / Math.log(high / low)) * (CHART.right - CHART.left);

/** A curve over a logarithmic axis, as a polyline's points. */
function curve(low: number, high: number, y: (v: number) => number) {
  return Array.from({ length: 161 }, (_, i) => low * (high / low) ** (i / 160))
    .map((v) => `${logX(v, low, high).toFixed(1)},${y(v).toFixed(1)}`)
    .join(" ");
}

function Axes({ low, high, marks }: { low: number; high: number; marks: readonly number[] }) {
  const locale = useLocale();
  return (
    <g>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {marks.map((mark) => {
        const x = logX(mark, low, high);
        return (
          <g key={mark}>
            <line x1={x} y1={CHART.base} x2={x} y2={CHART.base + 4} stroke="currentColor" />
            <text x={x} y={CHART.base + 14} fontSize={9} textAnchor="middle" className="fill-current">
              {formatNumber(mark, mark < 0.1 ? 2 : mark < 1 ? 1 : 0, locale)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Where a spot's word stands: the moon's above its dot to the left, the wall's below its dot to the right, where the
 *  curve leaves room; low on the curve, over the axis' numbers, both above, the moon's a line higher. */
function labelAt(wall: boolean, x: number, y: number, wallY: number) {
  const low = wallY > CHART.base - 18;
  if (wall && !low) {
    return x > CHART.right - 45 ? { x, y: y + 16, textAnchor: "middle" as const } : { x: x + 8, y: y + 11 };
  }
  const lift = !wall && low && wallY - y < 22 ? 11 : 0;
  if (x < CHART.left + 48) return { x, y: y - 9 - lift, textAnchor: "start" as const };
  return { x: x - 7, y: y - 5 - lift, textAnchor: "end" as const };
}

/**
 * How black the film gets for how much light: the reader's film, dashed the page's first one (grains of 1 µm that need
 * four atoms) where it is another, and on the curve the moon and the wall of the house, half as bright.
 */
export function CurveChart({ film, shown, page }: { film: Film; shown: DarkroomFigures; page: Film }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.darkroom.chart.${key}`);
  const [low, high] = LIGHT_UM2;
  const y = (d: number) => CHART.base - (d / 1.4) * (CHART.base - CHART.top);
  const black = (of: Film) => (light: number) => y(density(developable(light * of.grain_um ** 2, of.threshold)));
  const other = film.grain_um !== page.grain_um || film.threshold !== page.threshold;
  const spots = [
    { key: "moon", light: film.light_um2, d: shown.moon_density },
    { key: "wall", light: film.light_um2 * WALL, d: shown.wall_density },
  ]
    .filter(({ light }) => light >= low)
    .map((spot) => ({ ...spot, x: logX(spot.light, low, high) }));
  const wallY = y(shown.wall_density);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.darkroom.view.chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes low={low} high={high} marks={[0.1, 1, 10, 100]} />
      {[0, 1].map((d) => (
        <text key={d} x={CHART.left - 5} y={y(d) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {d}
        </text>
      ))}
      {other && (
        <polyline points={curve(low, high, black(page))} fill="none" stroke="currentColor" strokeDasharray="4 3" />
      )}
      <polyline points={curve(low, high, black(film))} fill="none" stroke={hue(CURVE_HUE)} strokeWidth={2.2} />
      {spots.map(({ key, x, d }) => (
        <g key={key}>
          <circle cx={x} cy={y(d)} r={4.5} fill={hue(CURVE_HUE)} />
          <text {...labelAt(key === "wall", x, y(d), wallY)} fontSize={10} className="fill-current">
            {c(key)}
          </text>
        </g>
      ))}
      <text x={4} y={12} fontSize={9} className="fill-current">
        {c("axis_density")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_light")}
      </text>
    </svg>
  );
}

/** Why four are better than one: the share of grains that develop, for a threshold of one atom and of four, over the atoms
 *  a grain has on average, with a tenth of an atom marked. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.darkroom.trick.${key}`);
  const [low, high] = [0.01, 30];
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const stray = logX(0.1, low, high);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.darkroom.view.trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes low={low} high={high} marks={[0.01, 0.1, 1, 10]} />
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        100
      </text>
      <text x={CHART.left - 5} y={CHART.base + 3} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <line x1={stray} y1={CHART.top + 4} x2={stray} y2={CHART.base} stroke="currentColor" strokeDasharray="3 3" />
      <polyline
        points={curve(low, high, (mean) => y(developable(mean, 1)))}
        fill="none"
        stroke={hue(OTHER_HUE)}
        strokeWidth={2}
      />
      <polyline
        points={curve(low, high, (mean) => y(developable(mean, 4)))}
        fill="none"
        stroke={hue(CURVE_HUE)}
        strokeWidth={2.2}
      />
      <text x={logX(0.69, low, high) - 8} y={y(0.55)} fontSize={10} textAnchor="end" className="fill-current">
        {c("one")}
      </text>
      <text x={logX(3.67, low, high) + 8} y={y(0.4)} fontSize={10} className="fill-current">
        {c("four")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {c("axis_share")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_atoms")}
      </text>
    </svg>
  );
}
