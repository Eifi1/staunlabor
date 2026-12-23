/**
 * The second card on the sieve of primes: a list of primes the reader puts
 * together, the product of them all plus one, and the primes it shows to be
 * missing (`EuclidCard`).
 *
 * Apart from `primes-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the list. Nothing is held back: the card is the
 * answer to the page's question, and the reader makes it with every tap.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { WidgetCard } from "@/shared/ui/widget";
import { RestartButton } from "./play-controls";
import { EuclidView } from "./primes-views";
import { fits, missing } from "./simulate/primes";
import { SIDE } from "./stage";

/** The primes one can always put on the list; any found joins them. */
const CHOICES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31] as const;

export function EuclidCard({
  primes: chosen,
  start,
  onPrimes,
}: {
  primes: readonly number[];
  start: readonly number[];
  onPrimes: (primes: readonly number[]) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const q = (key: string, values?: Record<string, string>) => t(`experiments.primes.list.${key}`, values);
  const n = (value: number) => formatNumber(value, 0, locale);
  // In order of size, however it came together.
  const primes = useMemo(() => [...chosen].sort((a, b) => a - b), [chosen]);
  const shown = useMemo(() => missing(primes), [primes]);
  const found = [...new Set(shown.factors)];
  const smallest = found[0];
  const room = fits(primes, smallest);
  const offered = [...new Set([...CHOICES, ...primes])].sort((a, b) => a - b);
  const toggle = (p: number) => onPrimes(primes.includes(p) ? primes.filter((each) => each !== p) : [...primes, p]);
  const said =
    shown.factors.length === 1
      ? q("prime", { number: n(shown.number) })
      : q("split", {
          number: n(shown.number),
          factors: shown.factors.map(n).join(" · "),
          found: new Intl.ListFormat(locale, { type: "conjunction" }).format(found.map(n)),
        });
  return (
    <WidgetCard
      title={q("title")}
      hint={q("hint")}
      actions={
        <RestartButton
          labels={{ restart: q("back") }}
          disabled={String(primes) === String(start)}
          onClick={() => onPrimes(start)}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <EuclidView primes={primes} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{q("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {said}
          </p>
          {room ? (
            <Button variant="secondary" size="sm" onClick={() => onPrimes([...primes, smallest])}>
              {q("add", { p: n(smallest) })}
            </Button>
          ) : (
            <p className="text-sm text-muted">{q("full", { p: n(smallest) })}</p>
          )}
          <div>
            <p className="mb-1 text-sm font-medium">{q("choose")}</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label={q("choose")}>
              {offered.map((p) => {
                const on = primes.includes(p);
                return (
                  <Button
                    key={p}
                    size="sm"
                    variant={on ? "accent" : "secondary"}
                    aria-pressed={on}
                    disabled={!on && !fits(primes, p)}
                    onClick={() => toggle(p)}
                  >
                    <span className="font-mono">{n(p)}</span>
                  </Button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </WidgetCard>
  );
}
