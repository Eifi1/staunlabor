/**
 * The drawing of the four places on reckoning with switches: `RowView` (the
 * switches, the places, the carry's wire and the lamps), and the lamp and the
 * wire every other drawing of the page takes from here.
 *
 * Apart from `adder-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `adder-sections.tsx` the
 * text below it, `adder-place.tsx` one place's inside, `adder-trick.tsx` the
 * trick's drawings and `adder-wide.tsx` the wider rows. Every wire drawn on or
 * off is the port's (`simulate/adder.ts`).
 */

import { useState, type KeyboardEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { carriesOf, PLACES, sumsOf, type BuildName, type State } from "./simulate/adder";
import { STAGE, VIEW_FRAME } from "./stage";

/** A wire or a lamp that is on, warm in both appearances; its glow; the ink on it. */
export const ON = "#f59e0b";
const LIT = "#fbbf24";
export const GLOW = "#fde68a";
export const ON_INK = "#1f2937";

/** Whether an element took the focus from the keyboard rather than a click:
 *  only then is its ring drawn. A browser that cannot tell draws it. */
function keyboardFocus(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/** A lamp with its digit: lit with a glow, or dark; `faint` where it does not count. */
export function Lamp({
  x,
  y,
  r,
  on,
  faint = false,
}: {
  x: number;
  y: number;
  r: number;
  on: boolean;
  faint?: boolean;
}) {
  return (
    <g opacity={faint ? 0.45 : 1}>
      {on && <circle cx={x} cy={y} r={r * 1.4} fill={GLOW} fillOpacity={0.4} />}
      <circle
        cx={x}
        cy={y}
        r={r}
        fill={on ? LIT : "var(--bg-surface)"}
        stroke="currentColor"
        strokeWidth={1.2}
        strokeDasharray={faint ? "3 3" : undefined}
      />
      <text
        x={x}
        y={y + r * 0.35}
        fontSize={r}
        fontWeight={700}
        textAnchor="middle"
        fill={on ? ON_INK : "currentColor"}
      >
        {on ? 1 : 0}
      </text>
    </g>
  );
}

/** A wire through these points: thick and warm when on. */
export function Wire({ points, on }: { points: readonly (readonly [number, number])[]; on: boolean }) {
  return (
    <polyline
      points={points.map((p) => p.join(",")).join(" ")}
      fill="none"
      stroke={on ? ON : "currentColor"}
      strokeOpacity={on ? 1 : 0.4}
      strokeWidth={on ? 3 : 1.4}
      strokeLinejoin="round"
    />
  );
}

/** Something in a drawing one can press, with the mouse, a finger or the keyboard. */
function Press({
  label,
  pressed,
  frame,
  onPress,
  children,
}: {
  label: string;
  pressed: boolean;
  /** Its area, a finger's size: x, y, width, height. */
  frame: readonly [number, number, number, number];
  onPress?: () => void;
  children: ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  const [x, y, width, height] = frame;
  if (!onPress) return <g>{children}</g>;
  const keys = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onPress();
  };
  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={pressed}
      aria-label={label}
      className="cursor-pointer outline-none"
      onClick={onPress}
      onKeyDown={keys}
      onFocus={(e) => setFocused(keyboardFocus(e.currentTarget))}
      onBlur={() => setFocused(false)}
    >
      <rect x={x} y={y} width={width} height={height} fill="transparent" />
      {children}
      {focused && (
        <rect
          x={x + 1}
          y={y + 1}
          width={width - 2}
          height={height - 2}
          rx={8}
          fill="none"
          stroke="currentColor"
          strokeDasharray="4 3"
        />
      )}
    </g>
  );
}

/** A toggle switch: its knob to the right and warm when on, its digit on the knob. */
function Toggle({ x, y, on }: { x: number; y: number; on: boolean }) {
  return (
    <g>
      <rect
        x={x - 25}
        y={y - 14}
        width={50}
        height={28}
        rx={14}
        fill={on ? ON : "var(--bg-surface)"}
        fillOpacity={on ? 0.45 : 1}
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <circle cx={x + (on ? 11 : -11)} cy={y} r={11} fill={on ? LIT : "currentColor"} fillOpacity={on ? 1 : 0.25} />
      <text
        x={x + (on ? 11 : -11)}
        y={y + 5}
        fontSize={14}
        fontWeight={700}
        textAnchor="middle"
        fill={on ? ON_INK : "currentColor"}
      >
        {on ? 1 : 0}
      </text>
    </g>
  );
}

/** The row in its own units: the first place's middle, the places' pitch and the rows' heights. */
const ROW = { width: 470, height: 306, ones: 352, pitch: 80, values: 20, a: 48, b: 94, box: 150, half: 28, lamps: 246 };
const LAMP_16 = 42;
const NINTH = 432;

interface RowProps {
  /** The digits of both numbers and the ninth switch, the ones first. */
  a: readonly number[];
  b: readonly number[];
  one: number;
  build: BuildName;
  state: State;
  /** The highest place counts −8, and the last carry not at all. */
  signed: boolean;
  /** The decimal readings beside the rows. */
  said: { a: string; b: string; lamps: string };
  /** The place whose inside is drawn below. */
  chosen?: number;
  onSwitch?: (which: "a" | "b" | "one", place: number) => void;
  onPlace?: (place: number) => void;
}

/**
 * Two rows of four switches, a number each, the ones at the right; under every
 * pair its place, a box of gates; the carry's wire from each place to the next
 * on its left, the first from the ninth switch, the last to a fifth lamp; and
 * under each place its lamp. What is on is warm and thick and says 1. A tap or
 * Enter throws a switch, and on a box opens it below.
 */
export function RowView(props: RowProps) {
  const { a, b, one, build, state, signed, said, chosen, onSwitch, onPlace } = props;
  const { t } = useTranslation();
  const v = (key: string, values?: Record<string, string>) => t(`experiments.adder.row.${key}`, values);
  const sums = sumsOf(build, state);
  const carries = carriesOf(build, state);
  const xOf = (j: number) => ROW.ones - j * ROW.pitch;
  const valueOf = (j: number) => (signed && j === PLACES - 1 ? -(2 ** j) : 2 ** j);
  const shown = (value: number) => String(value).replace("-", "−");
  const lampEdge = ROW.lamps - 17;
  return (
    <svg
      viewBox={`0 0 ${ROW.width} ${ROW.height}`}
      role={onSwitch ? "group" : "img"}
      aria-label={t("experiments.adder.view_row")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {(["a", "b"] as const).map((which) => (
        <text key={which} x={8} y={ROW[which] + 5} fontSize={15} fontWeight={700} className="fill-current">
          {said[which]}
        </text>
      ))}
      <Wire
        points={[
          [NINTH, ROW.b + 14],
          [NINTH, ROW.box],
          [ROW.ones + ROW.half, ROW.box],
        ]}
        on={one === 1}
      />
      <Wire
        points={[
          [xOf(PLACES - 1) - ROW.half, ROW.box],
          [LAMP_16, ROW.box],
          [LAMP_16, lampEdge],
        ]}
        on={!signed && carries[PLACES - 1] === 1}
      />
      <Press
        label={v("ninth", { state: String(one) })}
        pressed={one === 1}
        frame={[NINTH - 36, ROW.b - 40, 72, 62]}
        onPress={onSwitch && (() => onSwitch("one", 0))}
      >
        <text x={NINTH} y={ROW.b - 24} fontSize={13} textAnchor="middle" className="fill-current">
          +1
        </text>
        <Toggle x={NINTH} y={ROW.b} on={one === 1} />
      </Press>
      {a.map((_, j) => {
        const x = xOf(j);
        const value = shown(valueOf(j));
        return (
          <g key={j}>
            <text x={x} y={ROW.values} fontSize={13} textAnchor="middle" className="fill-current">
              {value}
            </text>
            {j < PLACES - 1 && (
              <Wire
                points={[
                  [x - ROW.half, ROW.box],
                  [x - ROW.pitch + ROW.half, ROW.box],
                ]}
                on={carries[j] === 1}
              />
            )}
            {/* The upper switch's wire passes the lower one at its left. */}
            <Wire
              points={[
                [x - 25, ROW.a],
                [x - 33, ROW.a],
                [x - 33, ROW.b + 20],
                [x - 12, ROW.b + 20],
                [x - 12, ROW.box - ROW.half],
              ]}
              on={a[j] === 1}
            />
            <Wire
              points={[
                [x + 12, ROW.b + 14],
                [x + 12, ROW.box - ROW.half],
              ]}
              on={b[j] === 1}
            />
            <Wire
              points={[
                [x, ROW.box + ROW.half],
                [x, lampEdge],
              ]}
              on={sums[j] === 1}
            />
            {(["a", "b"] as const).map((which) => {
              const bit = (which === "a" ? a : b)[j];
              return (
                <Press
                  key={which}
                  label={v("switch", { number: which.toUpperCase(), value: shown(valueOf(j)), state: String(bit) })}
                  pressed={bit === 1}
                  frame={[x - 36, ROW[which] - 21, 72, 42]}
                  onPress={onSwitch && (() => onSwitch(which, j))}
                >
                  <Toggle x={x} y={ROW[which]} on={bit === 1} />
                </Press>
              );
            })}
            <Press
              label={v("place", { value: String(2 ** j) })}
              pressed={chosen === j}
              frame={[x - ROW.half - 3, ROW.box - ROW.half - 3, 2 * ROW.half + 6, 2 * ROW.half + 6]}
              onPress={onPlace && (() => onPlace(j))}
            >
              <PlaceBox x={x} count={a[j] + b[j] + (j === 0 ? one : carries[j - 1])} chosen={chosen === j} />
            </Press>
            <Lamp x={x} y={ROW.lamps} r={17} on={sums[j] === 1} />
            <text x={x} y={ROW.lamps + 38} fontSize={12} textAnchor="middle" className="fill-current">
              {value}
            </text>
          </g>
        );
      })}
      <Lamp x={LAMP_16} y={ROW.lamps} r={17} on={carries[PLACES - 1] === 1} faint={signed} />
      <text x={LAMP_16} y={ROW.lamps + 38} fontSize={12} textAnchor="middle" className="fill-current">
        {signed ? v("not_counted") : 16}
      </text>
      <text x={NINTH} y={ROW.lamps + 6} fontSize={18} fontWeight={700} textAnchor="middle" className="fill-current">
        {said.lamps}
      </text>
    </svg>
  );
}

/** A place closed: how many of its three wires are on, as dots; framed where it is the one drawn below. */
function PlaceBox({ x, count, chosen }: { x: number; count: number; chosen: boolean }) {
  return (
    <g>
      <rect
        x={x - ROW.half}
        y={ROW.box - ROW.half}
        width={2 * ROW.half}
        height={2 * ROW.half}
        rx={7}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={chosen ? 3 : 1.2}
      />
      <text x={x} y={ROW.box - 2} fontSize={19} fontWeight={700} textAnchor="middle" className="fill-current">
        +
      </text>
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          cx={x + (i - 1) * 13}
          cy={ROW.box + 13}
          r={4.5}
          fill={i < count ? ON : "none"}
          stroke="currentColor"
          strokeWidth={1}
        />
      ))}
    </g>
  );
}
