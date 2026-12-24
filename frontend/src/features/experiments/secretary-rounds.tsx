/**
 * When to take it's many rounds: a thousand rounds at a press, from the page's
 * round on, played by the rule set above, against its exact chances.
 *
 * Apart from `secretary-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the rule and the round being played, this card
 * only reads them.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import type { Setup } from "./secretary-page";
import { BARS, PlacesChart } from "./secretary-views";
import { chance, MOST_ROUNDS, reachLast, rounds, ROUNDS_A_PRESS, type Rule } from "./simulate/secretary";

/** The rounds' shares, in per cent: each place to the tenth and the rest; the best, one of two, the last. */
function tally(found: readonly [number, number][], n: number) {
  const bars = new Array<number>(BARS + 1).fill(0);
  let best = 0;
  let two = 0;
  let last = 0;
  for (const [k, place] of found) {
    bars[Math.min(place, BARS + 1) - 1] += 1;
    best += place === 1 ? 1 : 0;
    two += place <= 2 ? 1 : 0;
    last += k === n ? 1 : 0;
  }
  const share = (count: number) => (100 * count) / Math.max(1, found.length);
  return { bars: bars.map(share), best: share(best), two: share(two), last: share(last) };
}

/** A thousand rounds at a press, from this round's seed on: the places taken, against the exact chances. */
export function SecretaryRounds({
  setup,
  rule,
  onSetup,
}: {
  setup: Setup;
  rule: Rule;
  onSetup: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { applicants, look, look_two } = rule;
  const count = setup.rounds;
  const found = useMemo(
    () => rounds({ applicants, look, look_two }, setup.seed, count),
    [applicants, look, look_two, setup.seed, count],
  );
  const exact = useMemo(() => {
    const r = { applicants, look, look_two };
    const best = chance(r, "best");
    return { best, two: chance(r, "two"), last: reachLast(r) };
  }, [applicants, look, look_two]);
  const shares = tally(found, applicants);
  const r = (key: string, values?: Record<string, string>) => t(`experiments.secretary.rounds.${key}`, values);
  const note = (p: number) => r("exact", { p: formatNumber(100 * p, 1, locale) });
  return (
    <WidgetCard
      title={r("title")}
      hint={r("hint")}
      actions={
        <Button
          size="sm"
          disabled={count >= MOST_ROUNDS}
          onClick={() => onSetup({ ...setup, rounds: Math.min(MOST_ROUNDS, count + ROUNDS_A_PRESS) })}
        >
          {r("run")}
        </Button>
      }
    >
      {count === 0 ? (
        <p className="text-sm text-secondary">{r("empty")}</p>
      ) : (
        <div className="space-y-3">
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PlacesChart shares={shares.bars} exact={[exact.best, exact.two - exact.best]} />
            <figcaption className="text-center text-caption text-muted">{r("caption")}</figcaption>
          </figure>
          <Figures
            tiles={[
              { key: "count", label: r("count"), value: count, digits: 0 },
              { key: "best", label: r("best"), value: shares.best, digits: 1, unit: "%", note: note(exact.best) },
              { key: "two", label: r("two"), value: shares.two, digits: 1, unit: "%", note: note(exact.two) },
              { key: "last", label: r("last"), value: shares.last, digits: 1, unit: "%", note: note(exact.last) },
            ]}
          />
        </div>
      )}
    </WidgetCard>
  );
}
