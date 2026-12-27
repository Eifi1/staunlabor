/**
 * What stands beside the board of the shortest round trip: `SalesmanColumn`,
 * the number of pins, the two strings laid by a button, the status, how long
 * trying them all would take, and the figures.
 *
 * Apart from `salesman-page.tsx`, which holds the state and the play, for the
 * size limits (Marcel, 2026-12-11). Every number is the port's
 * (`simulate/salesman.ts`).
 */

import { useTranslation } from "react-i18next";
import { Button, formatPowerOfTen } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SalesmanRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures } from "@/shared/ui/widget";
import { A_SECOND } from "./salesman-charts";
import type { Known } from "./salesman-page";
import { LEAST_PINS, MOST_PINS, length, nearest, tours, untangle, type Search, type Tour } from "./simulate/salesman";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.salesman.play.status",
  widest: {
    trying: { tried: "000" },
  },
};

type Say = (key: string, o?: Record<string, string>) => string;

/** A count in full up to a million million, then as a power of ten. */
const big = (value: number, locale: string) =>
  value < 1e12 ? formatNumber(value, 0, locale) : formatPowerOfTen(value, { locale });

const HOUR = 3600;
const DAY = 24 * HOUR;
const YEAR = 365.25 * DAY;
/** The units a time is told in, each from where the one before it would grow too long. */
const UNITS = [
  ["years", YEAR, 2 * YEAR],
  ["days", DAY, 2 * DAY],
  ["hours", HOUR, 2 * HOUR],
  ["minutes", 60, 120],
  ["seconds", 1, 0.1],
] as const;

/** So many seconds in words, in the unit that fits. */
function spell(say: Say, seconds: number, locale: string): string {
  const unit = UNITS.find(([, , from]) => seconds >= from);
  if (!unit) return say("times.none");
  const value = seconds / unit[1];
  const n = value >= 1e6 ? formatPowerOfTen(value, { locale }) : formatNumber(value, value < 10 ? 1 : 0, locale);
  return say(`times.${unit[0]}`, { n });
}

interface Shown {
  known: Known;
  order: Tour;
  crossed: number;
  search: Search;
  running: boolean;
}

/** What the reader is told: the search, the string on its way, or how good the closed one is. */
function statusOf(say: Say, { known, order, crossed, search, running }: Shown, locale: string): string {
  const { km } = known.board;
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  if (running) return say("status.trying", { tried: n(search.tried), all: big(tours(km.length), locale) });
  if (!order.length) return say("status.empty");
  if (order.length < km.length) return say("status.laying", { k: n(order.length), n: n(km.length) });
  const own = length(km, order);
  const over = 100 * (own / known.least - 1);
  if (known.shortest && own < known.least + 1e-6)
    return say(search.done ? "status.all" : "status.shortest", { km: n(own), all: big(tours(km.length), locale) });
  if (crossed) return say("status.crossed", { km: n(own), x: n(crossed) });
  if (!known.shortest) return say("status.bound", { km: n(own), over: n(over, 1) });
  return say(untangle(km, order) === order ? "status.stuck" : "status.longer", { km: n(own), over: n(over, 1) });
}

export function SalesmanColumn({
  setup,
  onSetup,
  onLay,
  ...shown
}: Shown & {
  setup: SalesmanRequest;
  onSetup: (next: SalesmanRequest) => void;
  onLay: (order: Tour) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p: Say = (key, o) => t(`experiments.salesman.play.${key}`, o);
  const { known, order, search } = shown;
  const pins = known.board.km.length;
  const all = tours(pins);
  const chosen = setup.board !== "burma" && setup.board !== "hundred";
  return (
    <>
      {chosen && (
        <SliderField
          label={p("pins")}
          unit=""
          value={setup.n}
          min={LEAST_PINS}
          max={MOST_PINS}
          step={1}
          digits={0}
          onChange={(v) => onSetup({ ...setup, n: Math.min(MOST_PINS, Math.max(LEAST_PINS, Math.round(v))) })}
        />
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => onLay(nearest(known.board.km, order[0] ?? 0))}>
          {p("nearest")}
        </Button>
        {known.shortest && (
          <Button variant="secondary" size="sm" onClick={() => onLay(known.shortest?.tour ?? [])}>
            {p("shortest")}
          </Button>
        )}
      </div>
      <StatusLine room={ROOM}>{statusOf(p, shown, locale)}</StatusLine>
      <p className="text-sm">
        {p("count", { n: String(pins), all: big(all, locale), time: spell(p, all / A_SECOND, locale) })}
      </p>
      <SalesmanFigures known={known} order={order} crossed={shown.crossed} search={search} />
    </>
  );
}

/** The string's length and how much of it is too much, its crossings, the trips tried, their best, the additions. */
function SalesmanFigures({ known, order, crossed, search }: Omit<Shown, "running">) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.salesman.figures.${key}`);
  const { km } = known.board;
  const closed = order.length === km.length;
  // Not yet closed, the string reaches from its first pin to the last pressed.
  const laid = order.reduce((sum, pin, k) => sum + (k ? km[order[k - 1]][pin] : 0), 0);
  const own = closed ? length(km, order) : laid;
  return (
    <Figures
      tiles={[
        { key: "string", label: f("string"), value: order.length ? own : null, digits: 0, unit: "km" },
        {
          key: "over",
          label: f(known.shortest ? "over" : "over_bound"),
          value: closed ? Math.max(0, 100 * (own / known.least - 1)) : null,
          digits: 1,
          unit: "%",
        },
        { key: "crossings", label: f("crossings"), value: crossed, digits: 0 },
        { key: "tried", label: f("tried"), value: search.tried, digits: 0 },
        { key: "best", label: f("best"), value: search.tried ? search.best_km : null, digits: 0, unit: "km" },
        {
          key: "steps",
          label: f("steps"),
          value: known.shortest?.steps ?? null,
          digits: 0,
          note: known.shortest ? undefined : f("steps_none"),
        },
      ]}
    />
  );
}
