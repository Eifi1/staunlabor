/**
 * The drawings of all the lights on's page: `BoardView`, `TrickView`.
 *
 * Apart from `lights-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `lights-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/lights.ts`).
 */

import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { lamps as lampCount, reach, type Board } from "./simulate/lights";
import { STAGE, VIEW_FRAME } from "./stage";

/** A lamp on: warm, in both appearances; its glow; the hue that marks a key to press. */
const LIT = "#fbbf24";
const GLOW = "#fde68a";
const MARK_HUE = 2;

/** The board's frame in its own units: a square, the ring's two radii, the grid's margin. */
const SIZE = 400;
const MID = SIZE / 2;
const RING = { lamps: 150, keys: 92 };
const GRID_PAD = 14;

/** Where the `i`-th of `n` places round a circle of radius `r` stands: the first at the top, clockwise. */
function around(i: number, n: number, r: number, cx = MID, cy = MID): [number, number] {
  const a = (2 * Math.PI * i) / n - Math.PI / 2;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

/** Whether a key took the focus from the keyboard rather than a click: only
 *  then is its dashed ring drawn. A browser that cannot tell draws it. */
function keyboardFocus(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/** A lamp: lit with a glow, or dark. */
function Lamp({ x, y, r, on, glow = 1.45 }: { x: number; y: number; r: number; on: boolean; glow?: number }) {
  return (
    <g>
      {on && <circle cx={x} cy={y} r={r * glow} fill={GLOW} fillOpacity={0.35} />}
      <circle
        cx={x}
        cy={y}
        r={r}
        fill={on ? LIT : "currentColor"}
        fillOpacity={on ? 1 : 0.12}
        stroke="currentColor"
        strokeOpacity={0.55}
      />
    </g>
  );
}

interface KeyProps {
  index: number;
  x: number;
  y: number;
  half: number;
  count: number;
  marked: boolean;
  onPress?: (key: number) => void;
  onLook: (key: number | null) => void;
}

/** A key: a rounded square, its presses written on it, ringed in the mark's
 *  hue when the page would press it; a button for the mouse, the finger and
 *  the keyboard. */
function Key({ index, x, y, half, count, marked, onPress, onLook }: KeyProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [focused, setFocused] = useState(false);
  const press = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onPress?.(index);
  };
  return (
    <g
      role={onPress ? "button" : undefined}
      tabIndex={onPress ? 0 : undefined}
      aria-label={t("experiments.lights.key", { k: index + 1, count })}
      className={`outline-none ${onPress ? "cursor-pointer" : ""}`}
      onClick={() => onPress?.(index)}
      onKeyDown={onPress ? press : undefined}
      onPointerEnter={() => onLook(index)}
      onPointerLeave={() => onLook(null)}
      onFocus={(e) => {
        setFocused(keyboardFocus(e.currentTarget));
        onLook(index);
      }}
      onBlur={() => {
        setFocused(false);
        onLook(null);
      }}
    >
      <rect
        x={x - half}
        y={y - half}
        width={2 * half}
        height={2 * half}
        rx={half * 0.35}
        fill="currentColor"
        fillOpacity={0.18}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {count > 0 && (
        <text
          x={x}
          y={y}
          fontSize={Math.min(16, half * 1.1)}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-current"
        >
          {formatNumber(count, 0, locale)}
        </text>
      )}
      {marked && (
        <rect
          x={x - half - 4}
          y={y - half - 4}
          width={2 * half + 8}
          height={2 * half + 8}
          rx={half * 0.45}
          fill="none"
          stroke={hue(MARK_HUE)}
          strokeWidth={2.5}
        />
      )}
      {focused && (
        <rect
          x={x - half - 7}
          y={y - half - 7}
          width={2 * half + 14}
          height={2 * half + 14}
          rx={half * 0.5}
          fill="none"
          stroke="currentColor"
          strokeDasharray="4 3"
        />
      )}
    </g>
  );
}

/** Where each lamp and each key of a board stands, and how large they are drawn. */
function layout(board: Board) {
  const n = lampCount(board);
  if (board.shape === "ring") {
    const lampR = Math.min(26, (0.38 * 2 * Math.PI * RING.lamps) / n);
    const half = Math.min(17, (0.33 * 2 * Math.PI * RING.keys) / n);
    return {
      lamp: (i: number) => around(i, n, RING.lamps),
      key: (i: number) => around(i, n, RING.keys),
      lampR,
      half,
      label: (i: number) => around(i, n, RING.lamps + lampR + 12),
      glow: 1.45,
    };
  }
  const cell = (SIZE - 2 * GRID_PAD) / board.size;
  const centre = (i: number): [number, number] => [
    GRID_PAD + ((i % board.size) + 0.5) * cell,
    GRID_PAD + (Math.floor(i / board.size) + 0.5) * cell,
  ];
  return { lamp: centre, key: centre, lampR: cell * 0.4, half: cell * 0.2, label: null, glow: 1.18 };
}

/**
 * The board: on a ring the lamps round the outside, numbered for up to twelve,
 * and their keys inside, each under its lamp; on a grid every square a lamp
 * with its key on it. Each key shows how often it was pressed; a key pressed
 * or looked at is joined by thin lines to the lamps it switches; the keys the
 * page would press are ringed. A tap or a click presses a key.
 */
export function BoardView({
  board,
  lit,
  counts,
  marked,
  onPress,
}: {
  board: Board;
  lit: readonly number[];
  counts: readonly number[];
  marked: readonly number[] | null;
  onPress?: (key: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [look, setLook] = useState<number | null>(null);
  const place = layout(board);
  const n = lampCount(board);
  const joined = look !== null && look < n ? reach(board, look) : [];
  const label = n <= 12 ? place.label : null;
  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role={onPress ? "group" : "img"}
      aria-label={t("experiments.lights.view_board")}
      className={`${VIEW_FRAME} ${STAGE.wide} aspect-square select-none`}
    >
      {joined.map((lamp) => {
        const [x1, y1] = place.key(look ?? 0);
        const [x2, y2] = place.lamp(lamp);
        return <line key={lamp} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeOpacity={0.45} />;
      })}
      {Array.from({ length: n }, (_, i) => {
        const [x, y] = place.lamp(i);
        return <Lamp key={`lamp${i}`} x={x} y={y} r={place.lampR} on={lit[i] === 1} glow={place.glow} />;
      })}
      {label &&
        Array.from({ length: n }, (_, i) => {
          const [x, y] = label(i);
          return (
            <text
              key={`n${i}`}
              x={x}
              y={y}
              fontSize={13}
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-current"
            >
              {formatNumber(i + 1, 0, locale)}
            </text>
          );
        })}
      {Array.from({ length: n }, (_, i) => {
        const [x, y] = place.key(i);
        return (
          <Key
            key={`key${i}`}
            index={i}
            x={x}
            y={y}
            half={place.half}
            count={counts[i] ?? 0}
            marked={marked?.includes(i) ?? false}
            onPress={onPress}
            onLook={setLook}
          />
        );
      })}
    </svg>
  );
}

/** The trick's two rings: the keys pressed and how often each lamp is switched. */
export interface TrickRing {
  n: number;
  keys: readonly number[];
  counts: readonly number[];
}

/** One ring of the trick: the lamps that change lit, each with its count; the pressed keys filled. */
function TrickRingView({ ring, cx, label }: { ring: TrickRing; cx: number; label: string }) {
  const locale = useLocale();
  const hue = useChartHue();
  const cy = 128;
  return (
    <g>
      {Array.from({ length: ring.n }, (_, i) => {
        const [x, y] = around(i, ring.n, 92, cx, cy);
        const [kx, ky] = around(i, ring.n, 54, cx, cy);
        const changes = ring.counts[i] % 2 === 1;
        return (
          <g key={i}>
            <Lamp x={x} y={y} r={19} on={changes} />
            <text x={x} y={y} fontSize={15} textAnchor="middle" dominantBaseline="central" className="fill-current">
              {formatNumber(ring.counts[i], 0, locale)}
            </text>
            <rect
              x={kx - 9}
              y={ky - 9}
              width={18}
              height={18}
              rx={4}
              fill={ring.keys[i] ? hue(MARK_HUE) : "currentColor"}
              fillOpacity={ring.keys[i] ? 0.85 : 0.12}
              stroke="currentColor"
              strokeOpacity={0.6}
            />
          </g>
        );
      })}
      <text x={cx} y={258} fontSize={15} textAnchor="middle" className="fill-current">
        {label}
      </text>
    </g>
  );
}

/**
 * The trick: on the left seven lamps and the five keys that switch the top
 * lamp alone, pressed once each; the number on each lamp counts how often it
 * is switched, 3 at the top and 2 everywhere else, so only the top lamp
 * changes and lights. On the right six lamps and four keys whose presses
 * switch every lamp twice: nothing changes.
 */
export function TrickView({ seven, six }: { seven: TrickRing; six: TrickRing }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox="0 0 560 272"
      role="img"
      aria-label={t("experiments.lights.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <TrickRingView ring={seven} cx={140} label={t("experiments.lights.trick.seven")} />
      <TrickRingView ring={six} cx={420} label={t("experiments.lights.trick.six")} />
    </svg>
  );
}
