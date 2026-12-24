/**
 * The drawings of the missing window's page: `StreetView` (the street, one window in it or not),
 * `ChanceView` (how soon the model finds it, with the visitor's finds under it) and `MeasuredView`
 * (what Rensink, O'Regan and Clark measured).
 *
 * Apart from `changeblind-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every
 * number drawn is the port's (`simulate/changeblind.ts`) or the visitor's own time.
 */

import { useState, type KeyboardEvent, type MouseEvent, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CENTRAL,
  COLUMNS,
  HOUSES,
  MARGINAL,
  NO_BLINK,
  PLACES,
  STOREYS,
  foundBy,
  foundByChance,
  type Search,
  type SearchFigures,
  type Street,
} from "./simulate/changeblind";
import { STAGE, VIEW_FRAME } from "./stage";

const FOUND_HUE = 4;
const MODEL_HUE = 2;
const FORGETS_HUE = 1;

/** The street in its own units: a house's width and pitch, its first window's corner, a window's place. */
const TOWN = { width: 360, height: 250, x: 5, pitch: 118, house: 114, pad: 3, top: 46, cellW: 27, cellH: 37 } as const;
/** Where the houses stand. */
const FOOT = TOWN.top + STOREYS * TOWN.cellH + 4;
/** A window's half width and height, its shutters and flowers apart. */
const PANE = { w: 6.5, h: 11 } as const;
const ACROSS = HOUSES * COLUMNS;

/** The middle of place `k`: house by house, storey by storey. */
function middleOf(k: number): [x: number, y: number] {
  const house = Math.floor(k / (COLUMNS * STOREYS));
  const within = k % (COLUMNS * STOREYS);
  const x = TOWN.x + house * TOWN.pitch + TOWN.pad + ((within % COLUMNS) + 0.5) * TOWN.cellW;
  return [x, TOWN.top + (Math.floor(within / COLUMNS) + 0.5) * TOWN.cellH];
}

/** The place at `x`, `y`; none in the sky, on the ground or between two houses. */
function placeAt(x: number, y: number): number | null {
  for (let k = 0; k < PLACES; k++) {
    const [mx, my] = middleOf(k);
    if (Math.abs(x - mx) <= TOWN.cellW / 2 && Math.abs(y - my) <= TOWN.cellH / 2) return k;
  }
  return null;
}

/** The place beside `k` for an arrow key, stopping at the street's edges. */
function moved(k: number, key: string): number {
  const inHouse = k % (COLUMNS * STOREYS);
  let across = Math.floor(k / (COLUMNS * STOREYS)) * COLUMNS + (inHouse % COLUMNS);
  let storey = Math.floor(inHouse / COLUMNS);
  if (key === "ArrowLeft") across = Math.max(0, across - 1);
  if (key === "ArrowRight") across = Math.min(ACROSS - 1, across + 1);
  if (key === "ArrowUp") storey = Math.max(0, storey - 1);
  if (key === "ArrowDown") storey = Math.min(STOREYS - 1, storey + 1);
  return Math.floor(across / COLUMNS) * COLUMNS * STOREYS + storey * COLUMNS + (across % COLUMNS);
}

/** A window, its middle at `x`, `y`: plain, arched, with shutters, with flowers, with a blind. */
function Pane({ x, y, look }: { x: number; y: number; look: number }) {
  const { w, h } = PANE;
  const frame =
    look === 1
      ? `M${x - w},${y + h} V${y - h + w} A${w},${w} 0 0 1 ${x + w},${y - h + w} V${y + h} Z`
      : `M${x - w},${y - h} H${x + w} V${y + h} H${x - w} Z`;
  return (
    <g>
      <path d={frame} className="fill-current" fillOpacity={0.3} stroke="currentColor" />
      <line x1={x} y1={y - h} x2={x} y2={y + h} stroke="currentColor" />
      {look === 2 &&
        [x - w - 4.5, x + w + 0.5].map((left) => (
          <rect key={left} x={left} y={y - h} width={4} height={2 * h} className="fill-current" fillOpacity={0.6} />
        ))}
      {look === 3 && (
        <rect x={x - w - 2} y={y + h - 4} width={2 * w + 4} height={5} className="fill-current" fillOpacity={0.7} />
      )}
      {look === 4 && <rect x={x - w} y={y - h} width={2 * w} height={h} className="fill-current" fillOpacity={0.45} />}
    </g>
  );
}

/** The three houses without their windows: walls, roofs of three kinds, and the ground. */
function Houses() {
  const roof = [
    (x: number) => `M${x - 2},${TOWN.top - 3} L${x + TOWN.house / 2},12 L${x + TOWN.house + 2},${TOWN.top - 3} Z`,
    (x: number) => `M${x},${TOWN.top - 3} V26 H${x + TOWN.house} V${TOWN.top - 3} Z`,
    (x: number) =>
      `M${x - 2},${TOWN.top - 3} L${x + 18},18 H${x + TOWN.house - 18} L${x + TOWN.house + 2},${TOWN.top - 3} Z`,
  ];
  return (
    <g>
      {roof.map((path, k) => {
        const x = TOWN.x + k * TOWN.pitch;
        return (
          <g key={k} className="fill-current">
            <path d={path(x)} fillOpacity={0.28} />
            <rect x={x} y={TOWN.top - 3} width={TOWN.house} height={FOOT - TOWN.top + 3} fillOpacity={0.09} />
          </g>
        );
      })}
      <line x1={0} y1={FOOT} x2={TOWN.width} y2={FOOT} stroke="currentColor" strokeWidth={1.5} />
    </g>
  );
}

/** What is on the screen at this moment. */
export interface Shown {
  /** The blink: nothing of the street at all. */
  blank: boolean;
  /** The second picture, without the window. */
  changed: boolean;
}

/** A frame round place `k`. */
function Mark({ k, colour, thick = 1.5 }: { k: number; colour: string; thick?: number }) {
  const [x, y] = middleOf(k);
  const [w, h] = [TOWN.cellW - 1, TOWN.cellH - 5];
  return (
    <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={3} fill="none" stroke={colour} strokeWidth={thick} />
  );
}

/**
 * The street: three houses with their windows, one of them there or not, or for the blink the empty
 * ground alone. While `onPick` is given, a tap or a click names a place, and so do the arrow keys with
 * Enter. A ring marks the window once it is known; frames mark what the model compares, and dots what
 * it has done with.
 */
export function StreetView({
  street,
  shown,
  ring = false,
  held = [],
  done = [],
  onPick,
  ref,
}: {
  street: Street;
  shown: Shown;
  ring?: boolean;
  held?: readonly number[];
  done?: readonly number[];
  onPick?: (place: number) => void;
  ref?: Ref<SVGSVGElement>;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [cursor, setCursor] = useState<number | null>(null);
  const pick = (e: MouseEvent<SVGSVGElement>) => {
    const point = svgPoint(e.currentTarget, e.clientX, e.clientY);
    const place = point && placeAt(point[0], point[1]);
    if (onPick && place !== null) onPick(place);
  };
  const keys = (e: KeyboardEvent<SVGSVGElement>) => {
    if (!onPick) return;
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      setCursor((k) => (k === null ? 0 : moved(k, e.key)));
    } else if (e.key === "Enter" && cursor !== null) {
      e.preventDefault();
      onPick(cursor);
    }
  };
  const gone = street.places[street.missing];
  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${TOWN.width} ${TOWN.height}`}
      role={onPick ? "application" : "img"}
      aria-label={t("experiments.changeblind.view_street")}
      tabIndex={onPick ? 0 : -1}
      onClick={onPick ? pick : undefined}
      onKeyDown={onPick ? keys : undefined}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g data-testid={shown.blank ? "blink" : shown.changed ? "without" : "with"}>
        {!shown.blank && (
          <>
            <Houses />
            {street.places.map((k, i) => {
              if (shown.changed && i === street.missing) return null;
              const [x, y] = middleOf(k);
              return <Pane key={k} x={x} y={y} look={street.looks[i]} />;
            })}
          </>
        )}
      </g>
      {done.map((i) => {
        const [x, y] = middleOf(street.places[i]);
        return <circle key={i} cx={x} cy={y - PANE.h - 3.5} r={2} fill={hue(MODEL_HUE)} />;
      })}
      {held.map((i) => (
        <Mark key={i} k={street.places[i]} colour={hue(MODEL_HUE)} />
      ))}
      {onPick && cursor !== null && <Mark k={cursor} colour="currentColor" thick={2} />}
      {ring && <Mark k={gone} colour={hue(FOUND_HUE)} thick={3} />}
    </svg>
  );
}

/** The chart in its own units. */
const CHART = { width: 400, height: 232, left: 40, right: 388, top: 52, base: 186 } as const;

/** The ticks' step for an axis of `most` alternations. */
const tickOf = (most: number) => [1, 2, 5, 10, 20].find((step) => most / step <= 8) ?? 50;

/**
 * How likely the window is found by each alternation: the model that never looks twice, a straight
 * stair to certainty, and the one that forgets, which trails behind for ever. Under the axis a stroke
 * for each of the visitor's own finds with the blink; past the chart's end it stands at the edge.
 */
export function ChanceView({ search, shown, mine }: { search: Search; shown: SearchFigures; mine: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = Math.max(5, Math.ceil(shown.latest * 1.5), Math.min(Math.ceil(Math.max(0, ...mine)), 3 * shown.latest));
  const x = (k: number) => CHART.left + (Math.min(k, most) / most) * (CHART.right - CHART.left);
  const y = (p: number) => CHART.base - p * (CHART.base - CHART.top);
  const stairs = (chance: (s: Search, k: number) => number) =>
    Array.from({ length: most }, (_, i) => `H${x(i + 1).toFixed(1)} V${y(chance(search, i + 1)).toFixed(1)}`).join(" ");
  const rows = [
    { key: "remembers", colour: hue(MODEL_HUE), chance: foundBy },
    { key: "forgets", colour: hue(FORGETS_HUE), chance: foundByChance },
  ];
  const step = tickOf(most);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.changeblind.view_chance")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0, 0.5, 1].map((p) => (
        <g key={p}>
          <line x1={CHART.left} y1={y(p)} x2={CHART.right} y2={y(p)} stroke="currentColor" opacity={p ? 0.25 : 1} />
          <text x={CHART.left - 4} y={y(p) + 4} fontSize={10} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * p, 0, locale)} %`}
          </text>
        </g>
      ))}
      {rows.map(({ key, colour, chance }, k) => (
        <g key={key}>
          <path d={`M${x(0)},${y(0)} ${stairs(chance)}`} fill="none" stroke={colour} strokeWidth={2.5} />
          <rect x={CHART.left} y={9 + k * 17} width={10} height={10} fill={colour} />
          <text x={CHART.left + 15} y={18 + k * 17} fontSize={11} className="fill-current">
            {t(`experiments.changeblind.chart.${key}`)}
          </text>
        </g>
      ))}
      {mine.map((k, i) => (
        <line
          key={i}
          data-testid="mine"
          x1={x(k)}
          y1={CHART.base + 2}
          x2={x(k)}
          y2={CHART.base + 12}
          stroke={hue(FOUND_HUE)}
          strokeWidth={3}
        />
      ))}
      {Array.from({ length: Math.floor(most / step) + 1 }, (_, i) => i * step).map((k) => (
        <text key={k} x={x(k)} y={CHART.base + 25} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(k, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.changeblind.chart.axis")}
      </text>
    </svg>
  );
}

/** The bars' drawing in its own units: the longest one's length for its 10.9 seconds. */
const BARS = { width: 400, height: 168, left: 8, long: 320 } as const;

/** What was measured in 1997: the mean time to name a change without the blink, and with it for the two kinds. */
export function MeasuredView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const bars = [
    { key: "no_blink", seconds: NO_BLINK[1], colour: hue(FORGETS_HUE) },
    { key: "central", seconds: CENTRAL[1], colour: hue(MODEL_HUE) },
    { key: "marginal", seconds: MARGINAL[1], colour: hue(MODEL_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.changeblind.view_measured")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {bars.map(({ key, seconds, colour }, k) => {
        const length = (seconds / MARGINAL[1]) * BARS.long;
        const y = 12 + k * 52;
        return (
          <g key={key}>
            <text x={BARS.left} y={y + 8} fontSize={12} className="fill-current">
              {t(`experiments.changeblind.trick.${key}`)}
            </text>
            <rect x={BARS.left} y={y + 16} width={length} height={18} rx={2} fill={colour} />
            <text x={BARS.left + length + 6} y={y + 30} fontSize={13} className="fill-current">
              {`${formatNumber(seconds, 1, locale)} s`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
