/**
 * The drawings of two switches and one lamp (`experiments.staircaseswitch`): `CircuitView`, the
 * battery, the switches and the lamp with every wire the battery is on; `BoardView`, the lamp in
 * every position of the switches; and `TrickView`, that map for the three ways to wire four switches.
 *
 * Apart from `staircaseswitch-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state. What is lit is the port's (`simulate/staircaseswitch.ts`).
 */

import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  board,
  flipped,
  isDown,
  lit,
  positionsOf,
  wires,
  WIRINGS,
  type Setup,
  type Wiring,
} from "./simulate/staircaseswitch";
import { STAGE, VIEW_FRAME } from "./stage";

/** A lamp or a wire that is on, warm in both appearances; the lamp's glow; the ink on it. */
const LIT = "#fbbf24";
const GLOW = "#fde68a";
const LIT_INK = "#1f2937";

/** The circuit's drawing in its own units: the pair of wires at `up` and `low`, the way back at `back`. */
const VIEW = { width: 360, height: 212, from: 46, to: 310, back: 20, up: 66, mid: 90, low: 114 };
const BATTERY = { x: 24, plus: 66, minus: 56 };
const LAMP = { x: 336, y: 56, r: 15 };
const ROCKER = { y: 136, height: 42, number: 199 };

/** Where the switches stand, and how far each reaches to either side. */
function places(count: number) {
  const cell = (VIEW.to - VIEW.from) / count;
  return { cell, reach: Math.min(20, cell * 0.3), at: (k: number) => VIEW.from + (k + 0.5) * cell };
}

/** Whether a switch took the focus from the keyboard rather than a click: only
 *  then is its dashed ring drawn. A browser that cannot tell draws it. */
function keyboardFocus(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/** A wire or a lever: a thin line, on a warm band where the battery is on it. */
interface Line {
  d: string;
  live: boolean;
  lever?: boolean;
}

/** The pair of wires, the levers at its ends and the crossings between. */
function stairLines(setup: Setup): Line[] {
  const { count } = setup;
  const { reach, at } = places(count);
  const on = wires(setup);
  const last = count - 1;
  const height = (wire: number) => (wire === 1 ? VIEW.low : VIEW.up);
  const lines: Line[] = [
    { d: `M${BATTERY.x},${BATTERY.plus}V${VIEW.mid}H${at(0) - reach}`, live: true },
    { d: `M${at(0) - reach},${VIEW.mid}L${at(0) + reach},${height(on[0])}`, live: true, lever: true },
  ];
  for (const wire of [0, 1]) {
    for (let k = 0; k < last; k++) {
      const live = on[k] === wire;
      lines.push({ d: `M${at(k) + reach},${height(wire)}H${at(k + 1) - reach}`, live });
      if (k + 1 === last) continue;
      const out = isDown(setup, k + 1) ? 1 - wire : wire;
      lines.push({
        d: `M${at(k + 1) - reach},${height(wire)}L${at(k + 1) + reach},${height(out)}`,
        live,
        lever: true,
      });
    }
  }
  const chosen = height(Number(isDown(setup, last)));
  lines.push({ d: `M${at(last) - reach},${chosen}L${at(last) + reach},${VIEW.mid}`, live: lit(setup), lever: true });
  lines.push({ d: `M${at(last) + reach},${VIEW.mid}H${LAMP.x}V${LAMP.y + LAMP.r}`, live: lit(setup) });
  return lines;
}

/** Plain switches one after the other: the battery reaches as far as the first open one. */
function seriesLines(setup: Setup): Line[] {
  const { count } = setup;
  const { reach, at } = places(count);
  const y = VIEW.mid;
  const lines: Line[] = [{ d: `M${BATTERY.x},${BATTERY.plus}V${y}H${at(0) - reach}`, live: true }];
  let live = true;
  for (let k = 0; k < count; k++) {
    const closed = isDown(setup, k);
    lines.push({ d: `M${at(k) - reach},${y}L${at(k) + reach},${closed ? y : VIEW.up}`, live, lever: true });
    live = live && closed;
    const end = k === count - 1 ? `H${LAMP.x}V${LAMP.y + LAMP.r}` : `H${at(k + 1) - reach}`;
    lines.push({ d: `M${at(k) + reach},${y}${end}`, live });
  }
  return lines;
}

/** Plain switches side by side between two rails: one closed one is enough. */
function parallelLines(setup: Setup): Line[] {
  const { count } = setup;
  const { reach, at } = places(count);
  const on = lit(setup);
  const lines: Line[] = [
    { d: `M${BATTERY.x},${BATTERY.plus}H${at(count - 1)}`, live: true },
    { d: `M${at(0)},${VIEW.low}H${LAMP.x}V${LAMP.y + LAMP.r}`, live: on },
  ];
  for (let k = 0; k < count; k++) {
    const closed = isDown(setup, k);
    const foot = closed ? `${at(k)},${VIEW.low - 8}` : `${at(k) + reach},${VIEW.low - 14}`;
    lines.push({ d: `M${at(k)},${VIEW.up}V${VIEW.up + 8}`, live: true });
    lines.push({ d: `M${at(k)},${VIEW.up + 8}L${foot}`, live: true, lever: true });
    lines.push({ d: `M${at(k)},${VIEW.low - 8}V${VIEW.low}`, live: on });
  }
  return lines;
}

/** The contacts a lever or a crossing ends at. */
function contactsOf({ wiring, count }: Setup): [number, number][] {
  const { reach, at } = places(count);
  const { up, mid, low } = VIEW;
  return Array.from({ length: count }, (_, k): [number, number][] => {
    const [left, right] = [at(k) - reach, at(k) + reach];
    if (wiring === "series")
      return [
        [left, mid],
        [right, mid],
      ];
    if (wiring === "parallel")
      return [
        [at(k), up + 8],
        [at(k), low - 8],
      ];
    const pair = (x: number): [number, number][] => [
      [x, up],
      [x, low],
    ];
    return [
      ...(k === 0 ? [[left, mid] as [number, number]] : pair(left)),
      ...(k === count - 1 ? [[right, mid] as [number, number]] : pair(right)),
    ];
  }).flat();
}

const LINES: Record<Wiring, (setup: Setup) => Line[]> = {
  stairs: stairLines,
  series: seriesLines,
  parallel: parallelLines,
};

/** One switch's rocker, pressed at the top or at the foot, and its number; a button over the switch's whole column. */
function Rocker({ setup, k, onFlip }: { setup: Setup; k: number; onFlip?: (k: number) => void }) {
  const { t } = useTranslation();
  const [focused, setFocused] = useState(false);
  const { cell, at } = places(setup.count);
  const width = Math.min(28, cell * 0.62);
  const down = isDown(setup, k);
  const { y, height } = ROCKER;
  return (
    <g
      role={onFlip ? "button" : undefined}
      tabIndex={onFlip ? 0 : undefined}
      aria-label={t(`experiments.staircaseswitch.scene.${down ? "down" : "up"}`, { k: String(k + 1) })}
      className={`outline-none ${onFlip ? "cursor-pointer" : ""}`}
      onClick={() => onFlip?.(k)}
      onKeyDown={(e: KeyboardEvent) => {
        if (!onFlip || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        onFlip(k);
      }}
      onFocus={(e) => setFocused(keyboardFocus(e.currentTarget))}
      onBlur={() => setFocused(false)}
    >
      <rect x={at(k) - cell / 2} y={40} width={cell} height={VIEW.height - 42} fill="transparent" />
      <rect
        x={at(k) - width / 2}
        y={y}
        width={width}
        height={height}
        rx={5}
        fill="var(--bg-surface)"
        stroke="currentColor"
      />
      <rect
        x={at(k) - width / 2 + 3}
        y={y + (down ? height / 2 : 3)}
        width={width - 6}
        height={height / 2 - 3}
        rx={3}
        fill="var(--text-primary)"
        fillOpacity={0.75}
      />
      <text x={at(k)} y={ROCKER.number} fontSize={14} fontWeight={600} textAnchor="middle" fill="var(--text-primary)">
        {k + 1}
      </text>
      {focused && (
        <rect
          x={at(k) - cell / 2 + 2}
          y={42}
          width={cell - 4}
          height={VIEW.height - 46}
          rx={6}
          fill="none"
          stroke="var(--text-primary)"
          strokeDasharray="4 3"
        />
      )}
    </g>
  );
}

/** The battery's two plates and the lamp, with the way back between them along the top. */
function BatteryAndLamp({ on }: { on: boolean }) {
  const { x, plus, minus } = BATTERY;
  const slant = LAMP.r * Math.SQRT1_2;
  return (
    <g>
      <path d={`M${x - 13},${plus}H${x + 13}`} stroke="var(--text-primary)" strokeWidth={2.5} />
      <path d={`M${x - 7},${minus}H${x + 7}`} stroke="var(--text-primary)" strokeWidth={5} />
      <text x={x - 9} y={plus + 15} fontSize={13} textAnchor="middle" className="fill-current">
        +
      </text>
      {on && <circle cx={LAMP.x} cy={LAMP.y} r={LAMP.r + 7} fill={GLOW} fillOpacity={0.5} data-testid="glow" />}
      <circle
        cx={LAMP.x}
        cy={LAMP.y}
        r={LAMP.r}
        fill={on ? LIT : "var(--bg-surface)"}
        stroke="currentColor"
        strokeWidth={2}
      />
      <path
        d={`M${LAMP.x - slant},${LAMP.y - slant}l${2 * slant},${2 * slant}m0,${-2 * slant}l${-2 * slant},${2 * slant}`}
        stroke={on ? LIT_INK : "currentColor"}
        strokeWidth={1.5}
      />
    </g>
  );
}

/** The battery, the switches and the lamp. With `onFlip` every switch is a button. */
export function CircuitView({ setup, label, onFlip }: { setup: Setup; label: string; onFlip?: (k: number) => void }) {
  const on = lit(setup);
  const lines: Line[] = [
    { d: `M${LAMP.x},${LAMP.y - LAMP.r}V${VIEW.back}H${BATTERY.x}V${BATTERY.minus}`, live: on },
    ...LINES[setup.wiring](setup),
  ];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role={onFlip ? "group" : "img"}
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {lines.map(({ d, live }, i) => live && <path key={i} d={d} stroke={LIT} strokeWidth={7} />)}
        {lines.map(({ d, lever }, i) => (
          <path key={i} d={d} stroke={lever ? "var(--text-primary)" : "currentColor"} strokeWidth={lever ? 2.5 : 1.5} />
        ))}
      </g>
      <g fill="var(--text-primary)">
        {contactsOf(setup).map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r={3} />
        ))}
      </g>
      <BatteryAndLamp on={on} />
      {Array.from({ length: setup.count }, (_, k) => (
        <Rocker key={k} setup={setup} k={k} onFlip={onFlip} />
      ))}
    </svg>
  );
}

const MAP = { width: 360, x: 64, y: 48, side: 288, cell: 48 };

/** The fields of the map alone, `cell` wide each, from the corner `x`, `y`. */
function Fields({ rows, x, y, cell }: { rows: boolean[][]; x: number; y: number; cell: number }) {
  return rows.flatMap((row, r) =>
    row.map((on, c) => (
      <rect
        key={`${r} ${c}`}
        x={x + c * cell + 1}
        y={y + r * cell + 1}
        width={cell - 2}
        height={cell - 2}
        rx={3}
        fill={on ? LIT : "var(--bg-surface)"}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
    )),
  );
}

/** Which way the switches `from` to `to` point in the position `down`. */
const arrows = (down: number, from: number, to: number) =>
  Array.from({ length: to - from }, (_, i) => ((down >> (from + i)) & 1 ? "↓" : "↑")).join("");

/** The lamp in every position of the switches: a ring where they stand, a dot where one flip leads. */
export function BoardView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const { wiring, count, down } = setup;
  const fields = positionsOf(count);
  const lamps = board(wiring, count);
  const first = Math.floor(count / 2);
  const columns = fields[0].length;
  const cell = Math.min(MAP.cell, MAP.side / Math.max(columns, fields.length));
  const x = MAP.x + (MAP.side - columns * cell) / 2;
  const height = MAP.y + fields.length * cell + 8;
  const near = Array.from({ length: count }, (_, k) => flipped(setup, k).down);
  const spots = fields.flatMap((row, r) => row.map((position, c) => ({ position, r, c })));
  const name = (from: number, to: number) =>
    to - from === 1
      ? t("experiments.staircaseswitch.scene.one", { k: String(to) })
      : t("experiments.staircaseswitch.scene.range", { from: String(from + 1), to: String(to) });
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${height}`}
      role="img"
      aria-label={t("experiments.staircaseswitch.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Fields rows={lamps} x={x} y={MAP.y} cell={cell} />
      {spots.map(({ position, r, c }) => {
        const [cx, cy] = [x + (c + 0.5) * cell, MAP.y + (r + 0.5) * cell];
        if (position === down)
          return (
            <circle
              key={position}
              cx={cx}
              cy={cy}
              r={cell * 0.3}
              fill="none"
              stroke={lamps[r][c] ? LIT_INK : "var(--text-primary)"}
              strokeWidth={3}
            />
          );
        if (!near.includes(position)) return null;
        return <circle key={position} cx={cx} cy={cy} r={4.5} fill={lamps[r][c] ? LIT_INK : "var(--text-primary)"} />;
      })}
      <g fontSize={12} className="fill-current">
        {fields[0].map((position, c) => (
          <text key={position} x={x + (c + 0.5) * cell} y={MAP.y - 7} textAnchor="middle">
            {arrows(position, first, count)}
          </text>
        ))}
        {fields.map(([position], r) => (
          <text key={position} x={x - 6} y={MAP.y + (r + 0.5) * cell + 4} textAnchor="end">
            {arrows(position, 0, first)}
          </text>
        ))}
        <text x={x + (columns * cell) / 2} y={MAP.y - 27} textAnchor="middle">
          {name(first, count)}
        </text>
        <text transform={`translate(${x - 50},${MAP.y + (fields.length * cell) / 2}) rotate(-90)`} textAnchor="middle">
          {name(0, first)}
        </text>
      </g>
    </svg>
  );
}

const SMALL = { count: 4, cell: 30, pad: 6 };

/** The map of four switches for the three ways to wire them. */
export function TrickView() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.staircaseswitch.trick.${key}`);
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {WIRINGS.map((wiring) => {
        const rows = board(wiring, SMALL.count);
        const side = rows.length * SMALL.cell + 2 * SMALL.pad;
        return (
          <figure key={wiring} className="mx-auto w-full max-w-48 space-y-1">
            <svg
              viewBox={`0 0 ${side} ${side}`}
              role="img"
              aria-label={w(`view_${wiring}`)}
              className={`${VIEW_FRAME} ${STAGE.wide}`}
            >
              <Fields rows={rows} x={SMALL.pad} y={SMALL.pad} cell={SMALL.cell} />
            </svg>
            <figcaption className="text-center text-caption text-muted">{w(wiring)}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}
