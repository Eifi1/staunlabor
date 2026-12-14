/**
 * The drawings of the three doors' page: `DoorsView`, the doors in a row.
 *
 * Apart from `doors-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `doors-sections.tsx` the
 * text below it, and this file the drawings. The car and the goat are the
 * site's own few strokes, schematic.
 */

import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import type { Game } from "./simulate/doors";
import { VIEW_FRAME } from "./stage";

/** The hues of staying and switching, in the play's drawing and in the charts. */
export const STAY_HUE = 2;
export const SWITCH_HUE = 1;
const CAR_HUE = 4;

/** The drawing: its width and height, the doors' top and height, the space
 *  the row may take, and the marks under it. */
const VIEW = { width: 320, height: 172, top: 24, door: 110, row: 300, mark: 146, label: 164 } as const;

/** A door's width and the gap after it, for `doors` doors in the row. */
function doorWidth(doors: number): { width: number; gap: number } {
  const gap = doors <= 5 ? 12 : 6;
  return { width: Math.min(78, (VIEW.row - gap * (doors - 1)) / doors), gap };
}

/** A car seen from the side, `size` wide, centred on the origin. */
function Car({ size, fill }: { size: number; fill: string }) {
  const h = size * 0.5;
  return (
    <g>
      <path
        d={`M ${-size / 2} ${h * 0.25} L ${-size / 2} ${-h * 0.05} Q ${-size / 2} ${-h * 0.2} ${-size * 0.35} ${-h * 0.2}
            L ${-size * 0.22} ${-h * 0.2} L ${-size * 0.12} ${-h * 0.55} L ${size * 0.18} ${-h * 0.55}
            L ${size * 0.3} ${-h * 0.2} L ${size * 0.42} ${-h * 0.15} Q ${size / 2} ${-h * 0.1} ${size / 2} ${h * 0.05}
            L ${size / 2} ${h * 0.25} Z`}
        fill={fill}
        stroke="currentColor"
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
      />
      {[-0.28, 0.28].map((at) => (
        <circle
          key={at}
          cx={at * size}
          cy={h * 0.3}
          r={size * 0.1}
          fill="var(--bg-surface)"
          stroke="currentColor"
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </g>
  );
}

/** A goat from the side, `size` wide, centred on the origin. */
function Goat({ size }: { size: number }) {
  const s = size / 2;
  return (
    <g stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" vectorEffect="non-scaling-stroke">
      <ellipse cx={-s * 0.1} cy={0} rx={s * 0.55} ry={s * 0.28} fill="currentColor" fillOpacity={0.35} />
      {[-0.5, -0.25, 0.1, 0.3].map((at) => (
        <line key={at} x1={at * s} y1={s * 0.2} x2={at * s} y2={s * 0.62} />
      ))}
      <line x1={s * 0.38} y1={-s * 0.1} x2={s * 0.62} y2={-s * 0.42} />
      <ellipse cx={s * 0.72} cy={-s * 0.4} rx={s * 0.2} ry={s * 0.13} fill="currentColor" fillOpacity={0.35} />
      <path d={`M ${s * 0.62} ${-s * 0.5} Q ${s * 0.5} ${-s * 0.85} ${s * 0.32} ${-s * 0.78}`} fill="none" />
      <line x1={s * 0.82} y1={-s * 0.3} x2={s * 0.8} y2={-s * 0.12} />
      <line x1={-s * 0.62} y1={-s * 0.08} x2={-s * 0.78} y2={-s * 0.3} />
    </g>
  );
}

/** What a door is in the drawing: closed, or open with what stands behind it. */
type Shown = "closed" | "goat" | "car";

/** A door `width` wide at `x`: closed, its panel and knob, or open, its panel
 *  swung aside and the goat or the car in the frame. */
function Door({ x, width, shown, ring }: { x: number; width: number; shown: Shown; ring: string | null }) {
  const hue = useChartHue();
  const cx = x + width / 2;
  const cy = VIEW.top + VIEW.door * 0.62;
  const inset = Math.min(6, width * 0.15);
  return (
    <>
      <rect
        x={x}
        y={VIEW.top}
        width={width}
        height={VIEW.door}
        rx={3}
        fill={shown === "closed" ? "var(--bg-surface)" : "currentColor"}
        fillOpacity={shown === "closed" ? 1 : 0.1}
        stroke={ring ?? "currentColor"}
        strokeWidth={ring ? 3 : 1}
        vectorEffect="non-scaling-stroke"
      />
      {shown === "closed" ? (
        <>
          <rect
            x={x + inset}
            y={VIEW.top + inset}
            width={width - 2 * inset}
            height={VIEW.door * 0.38}
            rx={2}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.5}
            vectorEffect="non-scaling-stroke"
          />
          <circle
            cx={x + width - Math.max(5, width * 0.16)}
            cy={VIEW.top + VIEW.door * 0.55}
            r={2.5}
            fill="currentColor"
          />
        </>
      ) : (
        <>
          <path
            d={`M ${x} ${VIEW.top} L ${x - width * 0.18} ${VIEW.top + 8} L ${x - width * 0.18} ${VIEW.top + VIEW.door - 8} L ${x} ${VIEW.top + VIEW.door} Z`}
            fill="var(--bg-surface)"
            stroke="currentColor"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
          <g transform={`translate(${cx} ${cy})`}>
            {shown === "car" ? (
              <Car size={Math.min(width * 0.85, 64)} fill={hue(CAR_HUE)} />
            ) : (
              <Goat size={Math.min(width * 0.8, 56)} />
            )}
          </g>
        </>
      )}
    </>
  );
}

/** Whether a door took the focus from the keyboard rather than a click: only
 *  then is its dashed ring drawn. A browser that cannot tell draws it. */
function keyboardFocus(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/** How a door shows: open if the host opened it or all are revealed. */
function shownOf(door: number, game: Game | null, reveal: boolean): Shown {
  if (!game || (!reveal && !game.opened.includes(door))) return "closed";
  return game.car === door ? "car" : "goat";
}

/**
 * The doors in a row, numbered from 1 over them: closed, or open with a goat
 * or the car behind them. Under the reader's first pick a mark; once a door is
 * chosen at the end, its frame in the colour of staying or of switching. A
 * door that may be chosen takes a click or a key (`onDoor`); the drawing is a
 * group, so each door is read out with its state.
 */
export function DoorsView({
  doors,
  game,
  reveal,
  final,
  onDoor,
  choosable,
}: {
  doors: number;
  /** The game once the first pick is made; before it, every door closed. */
  game: Game | null;
  /** Every door open: the game is over. */
  reveal: boolean;
  /** The door chosen at the end. */
  final: number | null;
  onDoor?: (door: number) => void;
  choosable?: (door: number) => boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [focused, setFocused] = useState<number | null>(null);
  const { width, gap } = doorWidth(doors);
  const left = (VIEW.width - (doors * width + (doors - 1) * gap)) / 2;
  const at = (door: number) => left + door * (width + gap);
  const pick = game?.pick ?? null;
  const ringOf = (door: number) => (final === door ? (final === pick ? hue(STAY_HUE) : hue(SWITCH_HUE)) : null);
  const labelOf = (door: number, shown: Shown) =>
    shown === "closed"
      ? t(door === pick ? "experiments.doors.door_mine" : "experiments.doors.door_closed", { door: door + 1 })
      : t(shown === "car" ? "experiments.doors.door_car" : "experiments.doors.door_goat", { door: door + 1 });
  const key = (door: number) => (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onDoor?.(door);
  };
  const markX = pick === null ? 0 : Math.min(Math.max(at(pick) + width / 2, 40), VIEW.width - 40);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="group"
      aria-label={t("experiments.doors.view")}
      className={`select-none ${VIEW_FRAME}`}
    >
      {Array.from({ length: doors }, (_, door) => {
        const shown = shownOf(door, game, reveal);
        const active = onDoor !== undefined && (choosable?.(door) ?? true);
        return (
          <g
            key={door}
            role={active ? "button" : "img"}
            tabIndex={active ? 0 : undefined}
            aria-label={labelOf(door, shown)}
            className={active ? "cursor-pointer outline-none" : "outline-none"}
            onClick={active ? () => onDoor(door) : undefined}
            onKeyDown={active ? key(door) : undefined}
            onFocus={(e) => setFocused(keyboardFocus(e.currentTarget) ? door : null)}
            onBlur={() => setFocused(null)}
          >
            <text x={at(door) + width / 2} y={16} textAnchor="middle" fontSize={11} className="fill-current">
              {door + 1}
            </text>
            <Door x={at(door)} width={width} shown={shown} ring={ringOf(door)} />
            {focused === door && (
              // The keyboard's place, dashed round the frame: a ring of its
              // own, never mistaken for the final door's.
              <rect
                x={at(door) - 3}
                y={VIEW.top - 3}
                width={width + 6}
                height={VIEW.door + 6}
                rx={5}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeDasharray="4 3"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </g>
        );
      })}
      {pick !== null && (
        <g fill={hue(STAY_HUE)}>
          <path
            d={`M ${at(pick) + width / 2} ${VIEW.mark - 8} l 6 9 l -12 0 Z`}
            stroke={hue(STAY_HUE)}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
          <text x={markX} y={VIEW.label} textAnchor="middle" fontSize={11}>
            {t("experiments.doors.mine")}
          </text>
        </g>
      )}
    </svg>
  );
}
