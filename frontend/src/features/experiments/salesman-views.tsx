/**
 * The main drawing of the shortest round trip: `BoardView`, the board with its
 * pins, the string round them and, while every trip is tried, the one in hand.
 *
 * Apart from `salesman-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `salesman-charts.tsx` the
 * charts, `salesman-sections.tsx` the text below. Every length and crossing
 * drawn is the port's (`simulate/salesman.ts`). The outline round the Swiss
 * towns is this site's own: straight lines between some seventy places at the
 * border, so rough that it only says where one is.
 */

import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { RADIUS_KM, SIDE_KM, SWISS, type Board, type BoardName, type Point, type Tour } from "./simulate/salesman";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the string, where it crosses itself, the best of the trips tried, the shortest. */
export const STRING_HUE = 0;
export const CROSS_HUE = 3;
export const TRIED_HUE = 4;
export const BEST_HUE = 2;

const FRAME = { width: 440, height: 300, margin: 22 } as const;

/** Places at the Swiss border, km east and north on the national grid, and three points in the lake of Geneva. */
const BORDER: readonly Point[] = [
  [486, 111],
  [488, 118],
  [494, 122],
  [500, 130],
  [498, 146],
  [510, 167],
  [518, 175],
  [527, 187],
  [525, 196],
  [535, 205],
  [543, 214],
  [554, 224],
  [563, 235],
  [559, 247],
  [563, 253],
  [568, 261],
  [578, 260],
  [582, 249],
  [598, 254],
  [601, 260],
  [611, 269],
  [616, 272],
  [627, 268],
  [647, 268],
  [660, 274],
  [674, 270],
  [683, 276],
  [677, 289],
  [686, 295],
  [696, 291],
  [694, 281],
  [707, 281],
  [731, 279],
  [746, 271],
  [755, 262],
  [766, 259],
  [768, 251],
  [757, 236],
  [758, 211],
  [782, 206],
  [796, 193],
  [822, 206],
  [831, 197],
  [826, 180],
  [832, 169],
  [818, 164],
  [806, 160],
  [804, 143],
  [808, 126],
  [797, 131],
  [785, 137],
  [774, 141],
  [760, 133],
  [752, 143],
  [746, 153],
  [737, 137],
  [731, 118],
  [723, 97],
  [723, 77],
  [715, 78],
  [710, 92],
  [698, 107],
  [688, 113],
  [680, 130],
  [670, 140],
  [660, 131],
  [655, 116],
  [645, 105],
  [634, 91],
  [618, 89],
  [602, 91],
  [583, 83],
  [570, 92],
  [563, 101],
  [553, 112],
  [553, 138],
  [540, 144],
  [524, 141],
  [512, 132],
  [508, 127],
  [510, 120],
  [502, 113],
  [492, 111],
];

/** Where each town's name stands: right or left of its pin, above or below it. */
const BESIDE: Record<(typeof SWISS)[number][0], readonly [number, number, "start" | "middle" | "end"]> = {
  zurich: [-11, -2, "end"],
  geneva: [8, 17, "start"],
  basel: [-9, 2, "end"],
  bern: [9, 14, "start"],
  lausanne: [-6, -10, "end"],
  lucerne: [9, 13, "start"],
  st_gallen: [0, -9, "middle"],
  chur: [10, 5, "start"],
  lugano: [10, 8, "start"],
  sion: [4, 19, "start"],
  neuchatel: [-9, -4, "end"],
  schaffhausen: [9, -3, "start"],
};
/** Burma's numbers that would cover one another above their pins: 6 and 12, 9 and 11, and 1 under 8. */
const APART: Partial<Record<number, readonly [number, number, "start" | "end"]>> = {
  0: [-9, 12, "end"],
  8: [7, 10, "start"],
  10: [7, -2, "start"],
  11: [-6, 12, "end"],
};

type Rectangle = readonly [west: number, south: number, east: number, north: number];
function boundsOf(name: BoardName, points: readonly Point[]): Rectangle {
  if (name === "random" || name === "hundred") return [0, 0, SIDE_KM, SIDE_KM];
  if (name === "ring") return [-RADIUS_KM, -RADIUS_KM, RADIUS_KM, RADIUS_KM];
  const all = name === "swiss" ? BORDER : points;
  const [x, y] = [all.map((p) => p[0]), all.map((p) => p[1])];
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
}

/** From kilometres to the drawing, north up, and how many px a kilometre is. */
function projection(name: BoardName, points: readonly Point[]) {
  const [west, south, east, north] = boundsOf(name, points);
  const room = [FRAME.width - 2 * FRAME.margin, FRAME.height - 2 * FRAME.margin];
  const scale = Math.min(room[0] / (east - west), room[1] / (north - south));
  const at = ([x, y]: Point): Point => [
    FRAME.width / 2 + scale * (x - (east + west) / 2),
    FRAME.height / 2 - scale * (y - (north + south) / 2),
  ];
  return { at, scale };
}

export const pathOf = (places: readonly Point[]) => places.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** What stands behind the pins: the border, the square the pins are thrown on, the circle. */
function Ground({ name, at }: { name: BoardName; at: (p: Point) => Point }) {
  const look = { fill: "var(--bg-surface)", stroke: "currentColor", strokeOpacity: 0.55, strokeWidth: 1.2 };
  if (name === "swiss") return <polygon points={pathOf(BORDER.map(at))} strokeLinejoin="round" {...look} />;
  if (name === "burma") return null;
  if (name === "ring") {
    const [x, y] = at([0, 0]);
    return <circle cx={x} cy={y} r={at([RADIUS_KM, 0])[0] - x} strokeDasharray="3 4" {...look} fill="none" />;
  }
  const [left, top] = at([0, SIDE_KM]);
  const side = at([SIDE_KM, 0])[0] - left;
  return <rect x={left - 8} y={top - 8} width={side + 16} height={side + 16} rx={4} {...look} />;
}

/** How long 100 km are, or 500 where that would be a speck. */
function Scale({ scale }: { scale: number }) {
  const locale = useLocale();
  const km = scale < 0.4 ? 500 : 100;
  const [x, y] = [10, FRAME.height - 10];
  const wide = km * scale;
  return (
    <g pointerEvents="none">
      <path d={`M ${x} ${y - 4} v 4 h ${wide.toFixed(1)} v -4`} fill="none" stroke="currentColor" />
      <text x={x + 2} y={y - 7} fontSize={10} className="fill-current">
        {`${formatNumber(km, 0, locale)} km`}
      </text>
    </g>
  );
}

/** Whether a pin took the focus from the keyboard rather than a press: only then is its dashed ring drawn. */
function keyboardFocus(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

interface PinProps {
  at: Point;
  /** How far its press reaches: half-way to the next pin at most. */
  reach: number;
  size: number;
  on: boolean;
  first: boolean;
  label: string;
  onPress?: () => void;
}

/** One pin, a button that takes the string to it. */
function Pin({ at, reach, size, on, first, label, onPress }: PinProps) {
  const hue = useChartHue();
  const [focused, setFocused] = useState(false);
  const [x, y] = at;
  const colour = hue(STRING_HUE);
  const press = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onPress?.();
  };
  return (
    <g
      role={onPress ? "button" : undefined}
      tabIndex={onPress ? 0 : undefined}
      aria-label={onPress ? label : undefined}
      aria-pressed={onPress ? on : undefined}
      className={`outline-none ${onPress ? "cursor-pointer" : ""}`}
      onClick={onPress}
      onKeyDown={onPress ? press : undefined}
      onFocus={(e) => setFocused(keyboardFocus(e.currentTarget))}
      onBlur={() => setFocused(false)}
    >
      <circle cx={x} cy={y} r={reach} fill="transparent" />
      {first && <circle cx={x} cy={y} r={size + 4} fill="none" stroke={colour} strokeWidth={1.6} />}
      <circle
        cx={x}
        cy={y}
        r={size}
        fill={on ? colour : "var(--bg-surface)"}
        stroke={on ? "var(--bg-surface)" : "currentColor"}
        strokeWidth={on ? 1 : 1.8}
      />
      {focused && (
        <circle cx={x} cy={y} r={size + 7} fill="none" stroke={hue(BEST_HUE)} strokeWidth={2.2} strokeDasharray="4 3" />
      )}
    </g>
  );
}

/** A pin's name: a town's, or its number on the board. */
function usePinName(name: BoardName): (pin: number) => string {
  const { t } = useTranslation();
  return (pin) => (name === "swiss" ? t(`experiments.salesman.towns.${SWISS[pin][0]}`) : String(pin + 1));
}

/** The pins' names: beside the towns, close above the others, none on the board of a hundred. */
function Names({ name, places }: { name: BoardName; places: readonly Point[] }) {
  const nameOf = usePinName(name);
  if (name === "hundred") return null;
  return (
    <g
      pointerEvents="none"
      fontSize={11}
      fill="var(--text-primary)"
      stroke="var(--bg-surface)"
      strokeWidth={3}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {places.map(([x, y], pin) => {
        const own = name === "swiss" ? BESIDE[SWISS[pin][0]] : name === "burma" ? APART[pin] : undefined;
        const [dx, dy, anchor] = own ?? [7, -6, "start"];
        return (
          <text key={pin} x={x + dx} y={y + dy} textAnchor={anchor}>
            {nameOf(pin)}
          </text>
        );
      })}
    </g>
  );
}

/** Half the way to the next pin, so that no two take the same press. */
function reaches(places: readonly Point[]): number[] {
  return places.map(([x, y], k) => {
    const next = Math.min(...places.map(([a, b], j) => (j === k ? Infinity : Math.hypot(a - x, b - y))));
    return Math.min(22, Math.max(5, next / 2));
  });
}

/**
 * The board: its pins, the string laid so far (`order`, closed once it holds
 * every pin), a ring wherever it crosses itself (`crossed`), and faintly the
 * trip in hand while all are tried (`trial`). `onPress` takes the string to a pin.
 */
export function BoardView({
  name,
  board,
  order,
  crossed,
  trial,
  onPress,
}: {
  name: BoardName;
  board: Board;
  order: Tour;
  crossed: readonly Point[];
  trial: Tour | null;
  onPress?: (pin: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const nameOf = usePinName(name);
  const { at, scale } = projection(name, board.points);
  const places = board.points.map(at);
  const reach = reaches(places);
  const closed = order.length === places.length;
  const size = name === "hundred" ? 3 : 5;
  const Path = closed ? "polygon" : "polyline";
  return (
    <svg
      viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
      role="group"
      aria-label={t("experiments.salesman.view_board")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <Ground name={name} at={at} />
      {trial && (
        <polygon
          points={pathOf(trial.map((pin) => places[pin]))}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeWidth={1.2}
        />
      )}
      <Path
        points={pathOf(order.map((pin) => places[pin]))}
        fill="none"
        stroke={hue(STRING_HUE)}
        strokeWidth={name === "hundred" ? 1.8 : 2.6}
        strokeLinejoin="round"
      />
      {crossed.map((point) => {
        const [x, y] = at(point);
        return <circle key={`${x} ${y}`} cx={x} cy={y} r={6} fill="none" stroke={hue(CROSS_HUE)} strokeWidth={2.2} />;
      })}
      <Scale scale={scale} />
      <Names name={name} places={places} />
      {places.map((place, pin) => {
        const stop = order.indexOf(pin);
        const words = { name: nameOf(pin), k: String(stop + 1) };
        return (
          <Pin
            key={pin}
            at={place}
            reach={reach[pin]}
            size={size}
            on={stop >= 0}
            first={stop === 0}
            label={t(stop < 0 ? "experiments.salesman.pin" : "experiments.salesman.pin_stop", words)}
            onPress={onPress && (() => onPress(pin))}
          />
        );
      })}
    </svg>
  );
}
