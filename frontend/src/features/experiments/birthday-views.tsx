/**
 * The drawing of the birthday paradox's page: `CalendarView`, the calendar on
 * the room's wall, a field for every day of the year and a dot for every
 * person's birthday.
 *
 * Apart from `birthday-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `birthday-sections.tsx`
 * the text below it, and this file the drawing. The months' names are the
 * browser's own for the page's language (`Intl`), so the calendar needs no
 * words of its own.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { useChartHue } from "@/shared/state/palette-store";
import { CALENDAR_DAYS, LEAP_DAY, MONTH_DAYS, type Births, type Variant } from "./simulate/birthday";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues of a birthday, of a day with a match, of your own, and of two on a
 *  day when three are asked for. */
export const PERSON_HUE = 2;
export const MATCH_HUE = 4;
export const YOURS_HUE = 1;
const TWO_HUE = 3;

/** The drawing: a column for the months' names, then 31 fields a row, `PITCH`
 *  apart, each `CELL` wide; a row of day numbers on top. */
const VIEW = { width: 372, height: 152, left: 31, top: 14 } as const;
const PITCH = 11;
const CELL = 10;
/** The day numbers written over the columns. */
const NUMBERED = [1, 10, 20, 31];

/** What the calendar shows: what counts, how birthdays fall, and the days
 *  drawn so far, with "someone shares yours" yours first. */
export interface Room {
  variant: Variant;
  births: Births;
  days: readonly number[];
}

/** Each calendar day's first index, 1 January at 0. */
const FIRST_OF = MONTH_DAYS.map((_, m) => MONTH_DAYS.slice(0, m).reduce((a, b) => a + b, 0));

/** The field of the calendar day `day`: its column and row. */
function place(day: number): { x: number; y: number } {
  let month = 0;
  while (month < 11 && day >= FIRST_OF[month + 1]) month += 1;
  return { x: VIEW.left + (day - FIRST_OF[month]) * PITCH, y: VIEW.top + month * PITCH };
}

/** The months' short names in the page's language, from a leap year's first days. */
function monthNames(locale: string): string[] {
  const format = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  return MONTH_DAYS.map((_, m) => format.format(new Date(Date.UTC(2024, m, 1))));
}

/** How many have their birthday on each day (yours not counted), and the
 *  newest person's day. */
function tally(room: Room): { counts: number[]; yours: number | null; newest: number | null } {
  const yours = room.variant === "you" && room.days.length > 0 ? room.days[0] : null;
  const people = room.variant === "you" ? room.days.slice(1) : room.days;
  const counts = new Array<number>(CALENDAR_DAYS).fill(0);
  for (const day of people) counts[day] += 1;
  return { counts, yours, newest: people.length > 0 ? people[people.length - 1] : null };
}

/** A day's fill: none, a person's, two when three are asked for, or a match's. */
function fillOf(room: Room, count: number, mine: boolean): "match" | "two" | "person" | null {
  if (count === 0) return null;
  if (room.variant === "you") return mine ? "match" : "person";
  if (count >= (room.variant === "triple" ? 3 : 2)) return "match";
  return count === 2 ? "two" : "person";
}

/** One day's field: empty, a dot, or filled with its count. */
function Day({
  room,
  day,
  count,
  mine,
  newest,
}: {
  room: Room;
  day: number;
  count: number;
  mine: boolean;
  newest: boolean;
}) {
  const hue = useChartHue();
  const { x, y } = place(day);
  const fill = fillOf(room, count, mine);
  const none = day === LEAP_DAY && room.births === "even";
  const colour = fill === "match" ? hue(MATCH_HUE) : fill === "two" ? hue(TWO_HUE) : hue(PERSON_HUE);
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={CELL}
        height={CELL}
        rx={2}
        fill={fill && (count > 1 || fill === "match") ? colour : "none"}
        stroke={mine ? hue(YOURS_HUE) : "currentColor"}
        strokeWidth={mine ? 2 : 0.6}
        strokeOpacity={mine ? 1 : none ? 0.15 : 0.35}
        strokeDasharray={none ? "1.5 1.5" : undefined}
      />
      {fill && count === 1 && fill !== "match" && <circle cx={x + CELL / 2} cy={y + CELL / 2} r={3} fill={colour} />}
      {count > 1 && (
        <text x={x + CELL / 2} y={y + 7.4} fontSize={7} textAnchor="middle" fill="white" fontWeight={600}>
          {count}
        </text>
      )}
      {newest && (
        <rect
          x={x - 1.5}
          y={y - 1.5}
          width={CELL + 3}
          height={CELL + 3}
          rx={3}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.2}
        />
      )}
    </g>
  );
}

/** The calendar on the wall: a field for every day, the months down, the days
 *  of the month across; a dot for a birthday, the count on a day with more,
 *  red where a match is, your own day ringed, the newest person's framed. */
export function CalendarView({ room }: { room: Room }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const names = useMemo(() => monthNames(locale), [locale]);
  const { counts, yours, newest } = tally(room);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.birthday.view_calendar")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {NUMBERED.map((d) => (
        <text
          key={d}
          x={VIEW.left + (d - 1) * PITCH + CELL / 2}
          y={VIEW.top - 4}
          fontSize={7}
          textAnchor="middle"
          className="fill-current"
        >
          {d}
        </text>
      ))}
      {names.map((name, m) => (
        <text
          key={name}
          x={VIEW.left - 4}
          y={VIEW.top + m * PITCH + 7.6}
          fontSize={7.5}
          textAnchor="end"
          className="fill-current"
        >
          {name}
        </text>
      ))}
      {counts.map((count, day) => (
        <Day key={day} room={room} day={day} count={count} mine={day === yours} newest={day === newest} />
      ))}
    </svg>
  );
}
