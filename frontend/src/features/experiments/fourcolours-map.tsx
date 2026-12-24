/**
 * The map of the four colours: `MapView`, its countries painted or white, the
 * borders between them, thick where two neighbours share a colour, and over it
 * the net of who borders on whom.
 *
 * Apart from `fourcolours-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `fourcolours-views.tsx` the text's drawings. Whose a hexagon is and who
 * borders on whom is the port's (`simulate/fourcolours.ts`). Switzerland's
 * outline is this site's own, laid of hexagons after swisstopo's open data.
 */

import { useMemo, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { beside, COLS, ROWS, SEA, type Atlas } from "./simulate/fourcolours";
import { STAGE, VIEW_FRAME } from "./stage";

/** The pot's colours in the order they are taken, by the palette's index: the first four the easiest to tell apart. */
const POT = [1, 5, 6, 3, 0, 8, 4] as const;
/** A colour of the pot, from 1 on, as it is drawn. */
export function usePot(): (colour: number) => string {
  const hue = useChartHue();
  return (colour) => (colour ? hue(POT[(colour - 1) % POT.length]) : "var(--bg-surface)");
}

/** A hexagon's width and the step from row to row, and the frame round them. */
const HEX = 20;
const ROW = (HEX * Math.sqrt(3)) / 2;
const SIDE_LENGTH = HEX / Math.sqrt(3);
const MARGIN = 6;
const FRAME = {
  width: (COLS + 0.5) * HEX + 2 * MARGIN,
  height: (ROWS - 1) * ROW + 2 * SIDE_LENGTH + 2 * MARGIN,
};

type Point = readonly [x: number, y: number];

function middleOf(cell: number): Point {
  const row = Math.floor(cell / COLS);
  return [MARGIN + HEX * ((cell % COLS) + (row % 2 ? 0.5 : 1)), MARGIN + SIDE_LENGTH + row * ROW];
}

const f = (value: number) => value.toFixed(1);

function hexagon(cell: number): string {
  const [x, y] = middleOf(cell);
  const [w, s] = [HEX / 2, SIDE_LENGTH];
  return `M${f(x)} ${f(y - s)}l${f(w)} ${f(s / 2)}v${f(s)}l${f(-w)} ${f(s / 2)}l${f(-w)} ${f(-s / 2)}v${f(-s)}z`;
}

/** The side two hexagons share, from their middles: its two ends, square to the line between these. */
function sideOf([ax, ay]: Point, [bx, by]: Point): readonly [Point, Point] {
  const [mx, my] = [(ax + bx) / 2, (ay + by) / 2];
  const [dx, dy] = [(-(by - ay) / HEX) * (SIDE_LENGTH / 2), ((bx - ax) / HEX) * (SIDE_LENGTH / 2)];
  return [
    [mx + dx, my + dy],
    [mx - dx, my - dy],
  ];
}

/** The middles of the six hexagons round one, those off the sheet too: its edge is a coast as well. */
const roundOf = ([x, y]: Point): Point[] =>
  Array.from({ length: 6 }, (_, k) => {
    const way = (k * Math.PI) / 3;
    return [x + HEX * Math.cos(way), y + HEX * Math.sin(way)];
  });

const apart = ([ax, ay]: Point, [bx, by]: Point) => Math.hypot(ax - bx, ay - by);

/** Where a country's name stands: at its mean, or, where that lies outside it, in the hexagon farthest from its borders. */
function placeOf(cells: readonly number[], own: readonly number[], country: number): Point {
  const middles = own.map(middleOf);
  const meanOf = (k: 0 | 1) => middles.reduce((sum, p) => sum + p[k], 0) / own.length;
  const mean: Point = [meanOf(0), meanOf(1)];
  if (middles.some((p) => apart(p, mean) < HEX / 2)) return mean;
  const rim = cells.flatMap((c, cell) => (c === country ? [] : [middleOf(cell)]));
  const depth = middles.map((p) => Math.min(...rim.map((q) => apart(p, q))));
  return middles[depth.indexOf(Math.max(...depth))];
}

interface Outline {
  /** Each country's hexagons as one path, and where its name stands. */
  shapes: { d: string; place: Point; size: number }[];
  coast: string;
  /** The border of each pair of neighbours, and the way the net's line takes across it. */
  borders: { a: number; b: number; d: string; line: string }[];
}

const stroke = (sides: readonly (readonly [Point, Point])[]) =>
  sides.map(([[ax, ay], [bx, by]]) => `M${f(ax)} ${f(ay)}L${f(bx)} ${f(by)}`).join("");

function outlineOf({ cells, net }: Atlas): Outline {
  const own = net.map((): number[] => []);
  const sides = new Map<string, (readonly [Point, Point])[]>();
  const coast: (readonly [Point, Point])[] = [];
  cells.forEach((country, cell) => {
    if (country === SEA) return;
    own[country].push(cell);
    const here = middleOf(cell);
    const ashore = beside(cell).filter((b) => cells[b] !== SEA);
    for (const there of roundOf(here))
      if (!ashore.some((b) => apart(middleOf(b), there) < 1)) coast.push(sideOf(here, there));
    for (const b of ashore) {
      if (cells[b] <= country) continue;
      const key = `${country} ${cells[b]}`;
      sides.set(key, [...(sides.get(key) ?? []), sideOf(here, middleOf(b))]);
    }
  });
  const shapes = own.map((mine, country) => ({
    d: mine.map(hexagon).join(""),
    place: placeOf(cells, mine, country),
    size: mine.length,
  }));
  const borders = [...sides].map(([key, shared]) => {
    const [a, b] = key.split(" ").map(Number);
    const way = (p: Point) => apart(shapes[a].place, p) + apart(p, shapes[b].place);
    // The line crosses where the way from name to name is shortest.
    const crossing = shared
      .map(([p, q]): Point => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])
      .reduce((best, p) => (way(p) < way(best) ? p : best));
    const line = [shapes[a].place, crossing, shapes[b].place].map(([x, y]) => `${f(x)},${f(y)}`).join(" ");
    return { a, b, d: stroke(shared), line };
  });
  return { shapes, coast: stroke(coast), borders };
}

/** The net: a dot for each country, a line for each border. */
function NetLayer({ outline, colours, names }: { outline: Outline; colours: readonly number[]; names: Names }) {
  const pot = usePot();
  return (
    <g pointerEvents="none">
      {outline.borders.map(({ a, b, line }) => (
        <polyline
          key={`${a} ${b}`}
          points={line}
          fill="none"
          stroke={clashing(colours, a, b) ? undefined : "var(--text-primary)"}
          strokeWidth={clashing(colours, a, b) ? 4 : 1.8}
          strokeLinejoin="round"
          className={clashing(colours, a, b) ? "stroke-current text-danger" : undefined}
        />
      ))}
      {outline.shapes.map(({ place: [x, y] }, country) => (
        <g key={country}>
          <circle cx={x} cy={y} r={10} fill="var(--bg-surface)" />
          <circle cx={x} cy={y} r={10} fill={pot(colours[country])} stroke="var(--text-primary)" strokeWidth={1.4} />
          <Name x={x} y={y} text={names(country).short} size={9.5} />
        </g>
      ))}
    </g>
  );
}

const clashing = (colours: readonly number[], a: number, b: number) => colours[a] !== 0 && colours[a] === colours[b];

function Name({ x, y, text, size }: { x: number; y: number; text: string; size: number }) {
  return (
    <text
      x={x}
      y={y + size * 0.36}
      fontSize={size}
      fontWeight={600}
      textAnchor="middle"
      fill="var(--text-primary)"
      stroke="var(--bg-surface)"
      strokeWidth={2.6}
      strokeLinejoin="round"
      paintOrder="stroke"
      pointerEvents="none"
    >
      {text}
    </text>
  );
}

/** A country's name in full, and the short one on the map. */
export type Names = (country: number) => { name: string; short: string };

export function MapView({
  sheet,
  colours,
  names,
  net,
  onPaint,
}: {
  sheet: Atlas;
  /** Each country's colour, 0 for none. */
  colours: readonly number[];
  names: Names;
  /** Whether the net lies over the map. */
  net: boolean;
  onPaint?: (country: number) => void;
}) {
  const { t } = useTranslation();
  const pot = usePot();
  const outline = useMemo(() => outlineOf(sheet), [sheet]);
  const label = (country: number) =>
    t(`experiments.fourcolours.${colours[country] ? "country_painted" : "country_white"}`, {
      name: names(country).name,
      colour: String(colours[country]),
    });
  const press = (country: number) => (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onPaint?.(country);
  };
  return (
    <svg
      viewBox={`0 0 ${FRAME.width} ${FRAME.height.toFixed(1)}`}
      role={onPaint ? "group" : "img"}
      aria-label={t("experiments.fourcolours.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {outline.shapes.map(({ d }, country) => (
        <path
          key={country}
          d={d}
          fill={pot(colours[country])}
          // Of its own colour, or the seams between a country's hexagons would show.
          stroke={pot(colours[country])}
          strokeWidth={0.8}
          opacity={net ? 0.35 : 0.9}
          {...(onPaint && {
            role: "button",
            tabIndex: 0,
            "aria-label": label(country),
            className: "cursor-pointer outline-none focus-visible:[stroke-width:6] focus-visible:stroke-primary",
            onClick: () => onPaint(country),
            onKeyDown: press(country),
          })}
        />
      ))}
      <g fill="none" strokeLinecap="round" pointerEvents="none">
        <path d={outline.coast} stroke="currentColor" strokeWidth={1.6} />
        {outline.borders.map(({ a, b, d }) => (
          <path key={`${a} ${b}`} d={d} stroke="currentColor" strokeWidth={1.6} />
        ))}
        {!net &&
          outline.borders
            .filter(({ a, b }) => clashing(colours, a, b))
            .map(({ a, b, d }) => (
              <g key={`${a} ${b}`}>
                <path d={d} stroke="var(--bg-surface)" strokeWidth={8} />
                <path d={d} stroke="currentColor" strokeWidth={5} className="text-danger" />
              </g>
            ))}
      </g>
      {net ? (
        <NetLayer outline={outline} colours={colours} names={names} />
      ) : (
        outline.shapes.map(({ place: [x, y], size }, country) => (
          <Name key={country} x={x} y={y} text={names(country).short} size={size < 5 ? 11 : 13} />
        ))
      )}
    </svg>
  );
}
