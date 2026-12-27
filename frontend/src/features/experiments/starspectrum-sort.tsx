/**
 * Five stars to sort by their lines (`starspectrum`): the reader taps the strips from the hottest star to the coolest, and only
 * then the letters and temperatures come out. Apart from `starspectrum-page.tsx`, whose star it leaves alone.
 *
 * The rounds are fixed, not drawn: every one has stars whose hydrogen lines alone would mislead. All have the page's mixture and the
 * start's pressure. Nothing is counted or kept.
 */

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { WidgetCard } from "@/shared/ui/widget";
import { IconAction } from "./play-controls";
import { figures } from "./simulate/starspectrum";
import { StripView } from "./starspectrum-views";

/** The rounds' stars, K, in the order they stand on the page; none is in the right one already. */
const ROUNDS: readonly (readonly number[])[] = [
  [9000, 4500, 20000, 5772, 3300],
  [6500, 40000, 4500, 9000, 20000],
  [5772, 9000, 3300, 40000, 6500],
  [4500, 20000, 6500, 3300, 9000],
];

export function StarSort({ electronPa }: { electronPa: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<readonly number[]>([]);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.starspectrum.sort.${key}`, values);
  const temperatures = ROUNDS[round];
  const stars = useMemo(
    () => temperatures.map((temperature_k) => figures({ temperature_k, electron_pa: electronPa })),
    [temperatures, electronPa],
  );
  const done = picked.length === temperatures.length;
  const hottestFirst = [...temperatures].sort((a, b) => b - a);
  const right = picked.filter((star, place) => temperatures[star] === hottestFirst[place]).length;
  /** Taps a star onto the next place; a star tapped again leaves its place, and those after it move up. */
  const tap = (star: number) =>
    setPicked((before) => (before.includes(star) ? before.filter((other) => other !== star) : [...before, star]));
  const next = () => {
    setRound((round + 1) % ROUNDS.length);
    setPicked([]);
  };
  const said = !done
    ? s("next", { place: String(picked.length + 1) })
    : right === temperatures.length
      ? s("right")
      : s("wrong", { right: String(right), all: String(temperatures.length) });
  return (
    <WidgetCard
      title={s("title")}
      hint={s("hint")}
      actions={<IconAction icon={Shuffle} label={s("other")} variant="secondary" onClick={next} />}
    >
      <ul className="mx-auto w-full max-w-xl space-y-2">
        {stars.map((star, k) => {
          const place = picked.indexOf(k) + 1;
          const name = s("star", { number: String(k + 1) });
          return (
            <li key={temperatures[k]}>
              <button
                type="button"
                aria-pressed={place > 0}
                aria-label={place > 0 ? `${name}, ${s("place", { place: String(place) })}` : name}
                className="flex w-full items-center gap-3 rounded-lg border border-subtle bg-surface-2 p-2"
                onClick={() => tap(k)}
              >
                <span className="w-6 shrink-0 text-center text-lg font-semibold tabular-nums">{place || "–"}</span>
                <span className="min-w-0 flex-1">
                  <StripView depths={star.depths} />
                </span>
                {done && (
                  <span className="w-20 shrink-0 text-right text-sm tabular-nums">
                    {`${star.letter}: ${formatNumber(temperatures[k], 0, locale)}\u00a0K`}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-center text-sm font-medium text-primary" aria-live="polite">
        {said}
      </p>
    </WidgetCard>
  );
}
