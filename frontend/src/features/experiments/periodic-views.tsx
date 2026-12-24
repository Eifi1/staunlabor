/**
 * The drawings of the page about the table's gaps: `SeatsView` (the rooms row by row, who sits
 * where), `TableView` (the table of the elements lighting up), `EnergyChart` (what it costs to
 * take an electron away, element by element) and `TrickView` (why argon ends a row).
 *
 * Apart from `periodic-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `periodic-sections.tsx` the text below it, and this file
 * the drawings. Every number drawn is the port's (`simulate/periodic.ts`).
 */

import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { superscriptNumber, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  closings,
  ENERGIES_EV,
  LETTERS,
  MOST,
  mostOf,
  place,
  rooms,
  seats,
  shells,
  SYMBOLS,
  type Order,
  type Shell,
  type ShellFigures,
  type State,
} from "./simulate/periodic";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colour of a room, by its shape: s, p, d, f, g. */
const ROOM_HUES = [1, 0, 2, 4, 5];
const LINE_HUE = 0;
const END_HUE = 3;

/** A room's name, "3d". */
const nameOf = (n: number, l: number) => `${n}${LETTERS[l]}`;

/** Who sits in the rooms of the atom's own row, "[Ne] 3s¹"; the rows further in as the noble gas that fills them,
 *  or as "…" where the rooms fill level by level and no element is built like them. */
export function seatingOf(state: State, held: readonly Shell[] = shells(state)): string {
  const inside = closings(state.order).filter((end) => end < state.electrons);
  const core = inside[inside.length - 1];
  const known = core ? shells({ electrons: core, order: state.order === "levels" ? "levels" : "rule" }) : [];
  const own = held.filter(([n, l]) => !known.some((shell) => shell[0] === n && shell[1] === l));
  const written = own.map(([n, l, count]) => `${nameOf(n, l)}${superscriptNumber(count)}`).join(" ");
  if (!core) return written;
  return `${state.order === "levels" ? "…" : `[${SYMBOLS[core - 1]}]`} ${written}`;
}

/** The seats' drawing in its own units: a seat, the room for a name before its seats, a row's height. */
const SEATS = { width: 400, height: 268, left: 6, name: 24, high: 13, row: 36, foot: 262 };
/** The rooms of a row from left to right: by the rule as in the long table, by levels as they fill. */
const ACROSS: Record<Order, readonly number[]> = {
  rule: [0, 3, 2, 1],
  measured: [0, 3, 2, 1],
  levels: [0, 1, 2, 3, 4],
};

interface RoomAt {
  n: number;
  l: number;
  x: number;
  y: number;
}

/** Where every room stands, and how wide a seat is. A row begins with each new level. */
function seatingPlan(order: Order): { wide: number; at: RoomAt[] } {
  const across = ACROSS[order];
  const pairs = across.reduce((sum, l) => sum + 2 * l + 1, 0);
  const wide = (SEATS.width - 2 * SEATS.left - across.length * SEATS.name) / pairs;
  const starts = across.map((_, i) =>
    across.slice(0, i).reduce((x, l) => x + SEATS.name + (2 * l + 1) * wide, SEATS.left),
  );
  let row = 0;
  const at: RoomAt[] = [];
  for (const [n, l] of rooms(order)) {
    if (l === 0) row += 1;
    if (across.includes(l) && n <= (order === "levels" ? 5 : 7)) {
      at.push({ n, l, x: starts[across.indexOf(l)] + SEATS.name, y: SEATS.foot - row * SEATS.row });
    }
  }
  return { wide, at };
}

/** One room: its name, and its seats two by two, an upper and a lower one; the upper ones fill first. */
function Room({ room, wide, taken, newest }: { room: RoomAt; wide: number; taken: number; newest: boolean }) {
  const hue = useChartHue();
  const { n, l, x, y } = room;
  const across = 2 * l + 1;
  const color = hue(ROOM_HUES[l]);
  const r = Math.min(wide, SEATS.high) * 0.36;
  return (
    <g opacity={taken > 0 ? 1 : 0.55}>
      <text x={x - 4} y={y + SEATS.high + 4} textAnchor="end" fontSize={12} fontWeight={600} className="fill-current">
        {nameOf(n, l)}
      </text>
      {Array.from({ length: seats(l) }, (_, k) => {
        const left = x + (k % across) * wide;
        const top = y + Math.floor(k / across) * SEATS.high;
        const last = newest && k === taken - 1;
        return (
          <g key={k}>
            <rect
              x={left}
              y={top}
              width={wide}
              height={SEATS.high}
              fill={color}
              fillOpacity={k < taken ? 0.22 : 0}
              stroke="currentColor"
              strokeOpacity={0.45}
              strokeWidth={0.8}
            />
            {k < taken && (
              <circle
                cx={left + wide / 2}
                cy={top + SEATS.high / 2}
                r={last ? r + 1.4 : r}
                fill={color}
                stroke={last ? "currentColor" : "none"}
                strokeWidth={1.6}
              />
            )}
          </g>
        );
      })}
    </g>
  );
}

/**
 * The seats, row upon row, the innermost at the bottom: every room with its name, two seats
 * above one another for each of its turnings, a disc where an electron sits; the newest one
 * ringed where the order says which it is.
 */
export function SeatsView({ state, shown }: { state: State; shown: ShellFigures }) {
  const { t } = useTranslation();
  const { wide, at } = seatingPlan(state.order);
  const last = shown.shells[shown.shells.length - 1];
  return (
    <svg
      viewBox={`0 0 ${SEATS.width} ${SEATS.height}`}
      role="img"
      aria-label={t("experiments.periodic.view_seats")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {at.map((room) => (
        <Room
          key={nameOf(room.n, room.l)}
          room={room}
          wide={wide}
          taken={shown.shells.find(([n, l]) => n === room.n && l === room.l)?.[2] ?? 0}
          newest={state.order !== "measured" && room.n === last[0] && room.l === last[1]}
        />
      ))}
    </svg>
  );
}

/** The table's drawing: eighteen columns, the f rooms' elements in two rows of their own below. */
const TABLE = { width: 400, height: 212, left: 2, top: 4, wide: 22, high: 21, below: 14 };

/** Where an element's box stands. */
function boxOf(electrons: number): { x: number; y: number } {
  const [row, long] = place(electrons);
  const apart = long >= 3 && long <= 16;
  const column = apart || long < 3 ? long : long - 14;
  return {
    x: TABLE.left + (column - 1) * TABLE.wide,
    y: TABLE.top + (row - 1 + (apart ? 2 : 0)) * TABLE.high + (apart ? TABLE.below : 0),
  };
}
const BOXES = Array.from({ length: MOST }, (_, i) => boxOf(i + 1));

/** Each element's room in both orders: the one its last electron takes. */
const LAST_ROOMS = Object.fromEntries(
  (["rule", "levels"] as const).map((order) => [
    order,
    BOXES.slice(0, mostOf(order)).map((_, i) => shells({ electrons: i + 1, order }).slice(-1)[0][1]),
  ]),
) as Record<"rule" | "levels", number[]>;

/** One element: its box, coloured once its electron is in, ringed where the order ends a row. */
function Element({ electrons, state, ends }: { electrons: number; state: State; ends: boolean }) {
  const hue = useChartHue();
  const { x, y } = BOXES[electrons - 1];
  const room = LAST_ROOMS[state.order === "levels" ? "levels" : "rule"][electrons - 1];
  const inside = electrons <= state.electrons && room !== undefined;
  const now = electrons === state.electrons;
  return (
    <g>
      <rect
        x={x + 1}
        y={y + 1}
        width={TABLE.wide - 2}
        height={TABLE.high - 2}
        rx={2}
        fill={inside ? hue(ROOM_HUES[room]) : "none"}
        fillOpacity={now ? 0.75 : 0.28}
        stroke={ends ? hue(END_HUE) : "currentColor"}
        strokeOpacity={ends || now ? 1 : 0.3}
        strokeWidth={now ? 2.4 : ends ? 2 : 0.7}
      />
      <text
        x={x + TABLE.wide / 2}
        y={y + TABLE.high / 2 + 3.8}
        textAnchor="middle"
        fontSize={10.5}
        fontWeight={now ? 700 : 500}
        className="fill-current"
        opacity={inside ? 1 : 0.6}
      >
        {SYMBOLS[electrons - 1]}
      </text>
    </g>
  );
}

/**
 * The table of the elements, a box for every seat: coloured as far as the electrons go, by the
 * room of each one's last electron; the elements at which the chosen order ends a row ringed.
 * In the gap over the middle stands the element shown. A tap on a box fills up to it.
 */
export function TableView({
  state,
  shown,
  onElectrons,
}: {
  state: State;
  shown: ShellFigures;
  onElectrons: (electrons: number) => void;
}) {
  const { t } = useTranslation();
  const ends = closings(state.order);
  const click = (e: MouseEvent<SVGSVGElement>) => {
    const at = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!at) return;
    const [x, y] = at;
    const hit = BOXES.findIndex((b) => x >= b.x && x < b.x + TABLE.wide && y >= b.y && y < b.y + TABLE.high);
    if (hit >= 0 && hit < mostOf(state.order)) onElectrons(hit + 1);
  };
  const junction = TABLE.left + 2 * TABLE.wide;
  const middle = TABLE.left + 7 * TABLE.wide;
  return (
    <svg
      viewBox={`0 0 ${TABLE.width} ${TABLE.height}`}
      role="img"
      aria-label={t("experiments.periodic.view_table")}
      className={`${VIEW_FRAME} ${STAGE.wide} cursor-pointer`}
      onClick={click}
    >
      {/* Where the two rows below belong: between the second and the third column. */}
      <line
        x1={junction}
        x2={junction}
        y1={TABLE.top + 5 * TABLE.high}
        y2={TABLE.top + 9 * TABLE.high + TABLE.below}
        stroke="currentColor"
        strokeWidth={1.4}
        strokeDasharray="3 2"
      />
      {BOXES.map((_, i) => (
        <Element key={i} electrons={i + 1} state={state} ends={ends.includes(i + 1)} />
      ))}
      <text x={middle} y={TABLE.top + 27} textAnchor="middle" fontSize={17} fontWeight={700} className="fill-current">
        {`${state.electrons} ${t(`experiments.periodic.elements.${shown.symbol}`)}`}
      </text>
      <text x={middle} y={TABLE.top + 47} textAnchor="middle" fontSize={13} className="fill-current">
        {seatingOf(state, shown.shells)}
      </text>
    </svg>
  );
}

/** What keeps the value readable where it lies on the curve and the dashed lines. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 6, paintOrder: "stroke", strokeLinejoin: "round" } as const;
/** The chart's frame, in its own units. */
const CHART = { width: 400, height: 190, left: 28, right: 392, base: 164, top: 30, most: 25 };
const chartX = (electrons: number) => CHART.left + (electrons / 110) * (CHART.right - CHART.left);
const chartY = (ev: number) => CHART.base - (ev / CHART.most) * (CHART.base - CHART.top);
const POINTS = ENERGIES_EV.map((ev, i) => `${chartX(i + 1).toFixed(1)},${chartY(ev).toFixed(1)}`).join(" ");

/**
 * NIST's first ionisation energies of the first 108 elements, in electronvolts, with a dashed
 * line at every element that ends a row in the chosen order: by the rule each stands on a peak,
 * level by level two of them do not. The element shown has a dot and its value.
 */
export function EnergyChart({ state, shown }: { state: State; shown: ShellFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top } = CHART;
  const ends = closings(state.order).filter((end) => end <= ENERGIES_EV.length);
  const now = shown.energy_ev;
  const nowX = chartX(state.electrons);
  const beside = nowX > (left + right) / 2 ? -1 : 1;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.periodic.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 10, 20].map((ev) => (
        <g key={ev}>
          <line
            x1={left}
            x2={right}
            y1={chartY(ev)}
            y2={chartY(ev)}
            stroke="currentColor"
            strokeOpacity={ev ? 0.2 : 1}
          />
          <text x={left - 4} y={chartY(ev) + 4} textAnchor="end" fontSize={11} className="fill-current">
            {ev}
          </text>
        </g>
      ))}
      {ends.map((end) => (
        <g key={end}>
          <line
            x1={chartX(end)}
            x2={chartX(end)}
            y1={top}
            y2={base}
            stroke={hue(END_HUE)}
            strokeWidth={1.6}
            strokeDasharray="4 3"
          />
          <text x={chartX(end)} y={top - 5} textAnchor="middle" fontSize={12} fontWeight={600} className="fill-current">
            {SYMBOLS[end - 1]}
          </text>
        </g>
      ))}
      <polyline points={POINTS} fill="none" stroke={hue(LINE_HUE)} strokeWidth={1.6} strokeLinejoin="round" />
      {now !== null && (
        <>
          <circle cx={nowX} cy={chartY(now)} r={4.5} fill={hue(LINE_HUE)} stroke="currentColor" strokeWidth={1.4} />
          <text
            x={nowX + 9 * beside}
            y={chartY(now) - 6}
            textAnchor={beside < 0 ? "end" : "start"}
            fontSize={12}
            fontWeight={600}
            className="fill-current"
            {...HALO}
          >
            {`${shown.symbol} ${formatNumber(now, 2, locale)} eV`}
          </text>
        </>
      )}
      <text x={left} y={12} fontSize={11} className="fill-current">
        {t("experiments.periodic.chart.axis_energy")}
      </text>
      <text x={right} y={CHART.height - 8} textAnchor="end" fontSize={11} className="fill-current">
        {t("experiments.periodic.chart.axis_electrons")}
      </text>
    </svg>
  );
}

/** The trick's drawing: the first 36 seats twice, stacked room upon room. */
const TRICK = { width: 400, height: 306, base: 276, seat: 7.2, wide: 76, levels: 74, rule: 250, electrons: 36 };

interface Slab {
  name: string;
  l: number;
  from: number;
  to: number;
}

function stackOf(order: Order): Slab[] {
  let from = 0;
  return rooms(order)
    .map(([n, l]): Slab => {
      const slab = { name: nameOf(n, l), l, from, to: from + seats(l) };
      from = slab.to;
      return slab;
    })
    .filter((slab) => slab.to <= TRICK.electrons);
}
const STACKS = { levels: stackOf("levels"), rule: stackOf("rule") };
const stackY = (count: number) => TRICK.base - count * TRICK.seat;

/** One stack, a slab as high as its room has seats, with the elements that end a row beside it. */
function Stack({ order, x, outside }: { order: "levels" | "rule"; x: number; outside: -1 | 1 }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const edge = outside < 0 ? x : x + TRICK.wide;
  return (
    <g>
      {STACKS[order].map(({ name, l, from, to }) => (
        <g key={name}>
          <rect
            x={x}
            y={stackY(to)}
            width={TRICK.wide}
            height={(to - from) * TRICK.seat}
            fill={hue(ROOM_HUES[l])}
            fillOpacity={0.3}
            stroke="currentColor"
            strokeWidth={0.8}
          />
          <text
            x={x + TRICK.wide / 2}
            y={stackY((from + to) / 2) + 3.6}
            textAnchor="middle"
            fontSize={10}
            className="fill-current"
          >
            {name}
          </text>
        </g>
      ))}
      {closings(order)
        .filter((end) => end <= TRICK.electrons)
        .map((end) => (
          <g key={end}>
            <line
              x1={edge + outside * 8}
              x2={edge - outside * TRICK.wide}
              y1={stackY(end)}
              y2={stackY(end)}
              stroke={hue(END_HUE)}
              strokeWidth={2}
            />
            <text
              x={edge + outside * 12}
              y={stackY(end) + 4}
              textAnchor={outside < 0 ? "end" : "start"}
              fontSize={13}
              fontWeight={600}
              className="fill-current"
            >
              {`${end} ${SYMBOLS[end - 1]}`}
            </text>
          </g>
        ))}
      <text x={x + TRICK.wide / 2} y={TRICK.base + 20} textAnchor="middle" fontSize={12} className="fill-current">
        {t(`experiments.periodic.trick.${order}`)}
      </text>
    </g>
  );
}

/**
 * Why argon ends a row: the same eight rooms stacked twice, level by level on the left, by the
 * rule on the right. One pair changes places, 3d and 4s, and with it the end of the third row
 * moves from nickel to argon and a fourth one ends at krypton.
 */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.periodic.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {["3d", "4s"].map((name) => {
        const [a, b] = [STACKS.levels, STACKS.rule].map((stack) => stack.find((slab) => slab.name === name)!);
        const [x1, x2] = [TRICK.levels + TRICK.wide, TRICK.rule];
        const corners = [
          [x1, stackY(a.from)],
          [x1, stackY(a.to)],
          [x2, stackY(b.to)],
          [x2, stackY(b.from)],
        ];
        return (
          <polygon key={name} points={corners.map(String).join(" ")} fill={hue(ROOM_HUES[a.l])} fillOpacity={0.25} />
        );
      })}
      <Stack order="levels" x={TRICK.levels} outside={-1} />
      <Stack order="rule" x={TRICK.rule} outside={1} />
    </svg>
  );
}
