/**
 * Who sorts faster?'s second card, "many cards": the four methods' mean
 * questions for up to a billion cards and how long they take at a speed, beside
 * the fewest possible — the port's `many` (`simulate/sorting.ts`).
 *
 * Apart from `sorting-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the race; this card only reads and sets the
 * reader's number of cards and speed.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { FASTEST, HAND_SPEED, many, METHODS, MOST_MANY, SLOWEST } from "./simulate/sorting";
import { powerOfTen } from "./sorting-views";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.sorting.play.status",
  widest: {
    none: { k: "00" },
    some: { k: "000" },
  },
};

/** The reader's many cards and comparisons a second. */
export interface Many {
  cards: number;
  speed: number;
}

/** A computer's hundred million comparisons a second, assumed: the speed slider's second mark. */
const COMPUTER_SPEED = 1e8;

/** The units a time is said in, each from the time it starts at, in seconds. */
const UNITS = [
  ["us", 0, 1e-6],
  ["ms", 1e-3, 1e-3],
  ["s", 1, 1],
  ["min", 120, 60],
  ["h", 7200, 3600],
  ["d", 172_800, 86_400],
  ["y", 2 * 31_557_600, 31_557_600],
] as const;

/** A time in the unit that reads best: its number, the digits it is said to, and the unit's key. */
function durationOf(seconds: number): { value: number; digits: number; unit: string } {
  const [unit, , size] = [...UNITS].reverse().find(([, from]) => seconds >= from) ?? UNITS[0];
  const value = seconds / size;
  return { value, digits: value >= 100 ? 0 : value >= 10 ? 1 : 2, unit };
}

/** A count of questions: whole up to a million, as a power of ten beyond. */
function countText(q: number, locale: string): string {
  if (q < 1e6) return formatNumber(q, q < 1000 ? 1 : 0, locale);
  const exponent = Math.floor(Math.log10(q));
  return `${formatNumber(q / 10 ** exponent, 2, locale)}·${powerOfTen(exponent)}`;
}

export function ManyCard({ many: chosen, onMany }: { many: Many; onMany: (next: Many) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.sorting.many.${key}`, o);
  const shown = useMemo(() => many(chosen.cards, chosen.speed), [chosen.cards, chosen.speed]);
  const said = (seconds: number) => {
    const d = durationOf(seconds);
    return `${formatNumber(d.value, d.digits, locale)} ${t(`experiments.sorting.units.${d.unit}`)}`;
  };
  const tile = (key: string, label: string, seconds: number, note: string) => {
    const d = durationOf(seconds);
    return { key, label, value: d.value, digits: d.digits, unit: t(`experiments.sorting.units.${d.unit}`), note };
  };
  const status = p("status", {
    n: formatNumber(chosen.cards, 0, locale),
    v: formatSig(chosen.speed, locale, 3),
    slow: said(shown.times_s[0]),
    fast: said(shown.times_s[2]),
  });
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={p("cards")}
          unit=""
          value={chosen.cards}
          min={2}
          max={MOST_MANY}
          step={1}
          digits={0}
          log
          marks={[20, 1e6]}
          hint={p("cards_hint")}
          readoutClassName="w-48"
          onChange={(v) => onMany({ ...chosen, cards: Math.round(Math.min(MOST_MANY, Math.max(2, v))) })}
        />
        <SliderField
          label={p("speed")}
          unit={p("per_second")}
          value={chosen.speed}
          min={SLOWEST}
          max={FASTEST}
          step={1}
          digits={chosen.speed < 1 ? 1 : 0}
          log
          marks={[HAND_SPEED, COMPUTER_SPEED]}
          hint={p("speed_hint")}
          readoutClassName="w-48"
          onChange={(v) => onMany({ ...chosen, speed: Math.min(FASTEST, Math.max(SLOWEST, v)) })}
        />
      </div>
      <StatusLine room={ROOM}>{status}</StatusLine>
      <Figures
        tiles={[
          ...METHODS.map((m, i) =>
            tile(
              m,
              t(`experiments.sorting.methods.${m}`),
              shown.times_s[i],
              p("note", {
                q: countText(shown.means[i], locale),
                b: formatSig(shown.bits_per_question[i], locale, 2),
              }),
            ),
          ),
          tile("bound", p("bound"), shown.bound_s, p("bound_note", { q: countText(shown.bits, locale) })),
        ]}
      />
    </WidgetCard>
  );
}
