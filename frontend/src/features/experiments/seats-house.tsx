/**
 * The drawings of the play about half seats: `HouseView`, the council as a half circle
 * with every list's seats together, and `SizesView`, every council from one seat to
 * sixty: with which one a list gains a seat, loses one, or lies outside its rounded share.
 *
 * Apart from `seats-page.tsx`, which holds the state, for the size limits (Marcel,
 * 2026-12-11). What is drawn is the port's (`simulate/seats.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { NAMES } from "./seats-state";
import { apportion, MOST_SEATS, type Size } from "./simulate/seats";
import { STAGE, VIEW_FRAME } from "./stage";

const HOUSE = { width: 480, height: 268, x: 240, y: 210, inner: 96, outer: 186, dot: 21 } as const;
/** So many seats fit on one row, on two, on three; more take four. */
const ROWS = [6, 16, 33] as const;

interface Chair {
  x: number;
  y: number;
  r: number;
}

/** Where the seats stand, from the left end of the half circle to the right one. */
function chairs(seats: number): Chair[] {
  const rows = 1 + ROWS.filter((most) => seats > most).length;
  const gap = rows > 1 ? (HOUSE.outer - HOUSE.inner) / (rows - 1) : HOUSE.outer;
  const radii = Array.from({ length: rows }, (_, k) => HOUSE.outer - k * gap);
  // As many on a row as it is long: the rows share out the seats as the lists do.
  const onRow = apportion("remainder", radii.map(Math.round), seats).seats;
  const placed = radii.flatMap((radius, k) =>
    Array.from({ length: onRow[k] }, (_, i) => ({
      radius,
      turn: onRow[k] > 1 ? i / (onRow[k] - 1) : 0.5,
    })),
  );
  const step = Math.min(gap, ...radii.map((radius, k) => (Math.PI * radius) / Math.max(1, onRow[k] - 1)));
  return placed
    .sort((a, b) => a.turn - b.turn || b.radius - a.radius)
    .map(({ radius, turn }) => ({
      x: HOUSE.x - radius * Math.cos(Math.PI * turn),
      y: HOUSE.y - radius * Math.sin(Math.PI * turn),
      r: Math.min(HOUSE.dot, step * 0.44),
    }));
}

export function HouseView({ size, seats }: { size: Size; seats: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const places = useMemo(() => chairs(seats), [seats]);
  const whose = size.seats.flatMap((n, k) => Array.from({ length: n }, () => k));
  const names = NAMES.map((name) => t(`experiments.seats.lists.${name}`));
  // Room by the length of the name, with that of the dot, the number and the triangle:
  // even slots pushed "Kirsche 2 ▼" against "Zwetschge".
  const room = names.map((name) => name.length + 7);
  const unit = (HOUSE.width - 16) / room.reduce((sum, n) => sum + n, 0);
  return (
    <svg
      viewBox={`0 0 ${HOUSE.width} ${HOUSE.height}`}
      role="img"
      aria-label={t("experiments.seats.view_house")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {places.map(({ x, y, r }, k) => (
        <circle key={k} cx={x} cy={y} r={r} fill={hue(whose[k])} />
      ))}
      <text
        x={HOUSE.x}
        y={HOUSE.y - 8}
        fontSize={46}
        fontWeight={700}
        textAnchor="middle"
        fill="var(--text-primary)"
        data-seats
      >
        {formatNumber(seats, 0, locale)}
      </text>
      <text x={HOUSE.x} y={HOUSE.y + 14} fontSize={15} textAnchor="middle" className="fill-current">
        {t("experiments.seats.house_seats")}
      </text>
      {NAMES.map((name, k) => {
        const x = 8 + unit * (room.slice(0, k).reduce((sum, n) => sum + n, 0) + room[k] / 2);
        const lost = size.losers.includes(k);
        return (
          <text
            key={name}
            x={x}
            y={HOUSE.height - 12}
            fontSize={15}
            textAnchor="middle"
            fontWeight={600}
            fill="var(--text-primary)"
          >
            <tspan fill={hue(k)}>{"● "}</tspan>
            {names[k]} {formatNumber(size.seats[k], 0, locale)}
            {lost && <tspan fill="var(--danger)">{" ▼"}</tspan>}
          </text>
        );
      })}
    </svg>
  );
}

const SIZES = { width: 480, height: 226, left: 88, right: 470, top: 28, row: 38, bar: 24 } as const;

/** Each list a row, each council a column: a bar where the last seat went to it, a red
 *  triangle where it lost one, a yellow field where it lies outside its rounded share. */
export function SizesView({ all, seats }: { all: readonly Size[]; seats: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const slot = (SIZES.right - SIZES.left) / MOST_SEATS;
  const foot = SIZES.top + NAMES.length * SIZES.row;
  const xOf = (council: number) => SIZES.left + (council - 0.5) * slot;
  return (
    <svg
      viewBox={`0 0 ${SIZES.width} ${SIZES.height}`}
      role="img"
      aria-label={t("experiments.seats.view_sizes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${xOf(seats)} ${SIZES.top - 6}V${foot + 4}`}
        stroke="var(--text-primary)"
        strokeWidth={slot}
        opacity={0.18}
      />
      <text
        x={xOf(seats)}
        y={SIZES.top - 11}
        fontSize={14}
        fontWeight={600}
        textAnchor="middle"
        fill="var(--text-primary)"
      >
        {formatNumber(seats, 0, locale)}
      </text>
      {NAMES.map((name, k) => {
        const y = SIZES.top + k * SIZES.row + (SIZES.row - SIZES.bar) / 2;
        return (
          <g key={name}>
            <text x={8} y={y + 17} fontSize={14} fontWeight={600} fill="var(--text-primary)">
              {t(`experiments.seats.lists.${name}`)}
            </text>
            <path d={`M${SIZES.left} ${y + SIZES.bar}H${SIZES.right}`} stroke="currentColor" opacity={0.35} />
            {all.map((size, i) => (
              <Mark key={i} x={xOf(i + 1)} y={y} slot={slot} ink={hue(k)} size={size} before={all[i - 1]} list={k} />
            ))}
          </g>
        );
      })}
      {[1, 10, 20, 30, 40, 50, 60].map((council) => (
        <text key={council} x={xOf(council)} y={foot + 17} fontSize={13} textAnchor="middle" className="fill-current">
          {council}
        </text>
      ))}
      <text
        x={(SIZES.left + SIZES.right) / 2}
        y={SIZES.height - 6}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.seats.sizes_axis")}
      </text>
    </svg>
  );
}

/** What one council did to one list. */
function Mark({
  x,
  y,
  slot,
  ink,
  size,
  before,
  list,
}: {
  x: number;
  y: number;
  slot: number;
  ink: string;
  size: Size;
  before: Size | undefined;
  list: number;
}) {
  const gained = size.seats[list] > (before?.seats[list] ?? 0);
  const middle = y + SIZES.bar / 2;
  return (
    <>
      {size.outside[list] !== 0 && (
        <rect
          data-outside
          x={x - slot / 2}
          y={y - 5}
          width={slot}
          height={SIZES.bar + 5}
          fill="var(--warning)"
          opacity={0.6}
        />
      )}
      {gained && <rect x={x - slot * 0.32} y={y} width={slot * 0.64} height={SIZES.bar} fill={ink} />}
      {size.losers.includes(list) && <path data-lost d={`M${x - 8} ${middle - 7}h16l-8 14z`} fill="var(--danger)" />}
    </>
  );
}
