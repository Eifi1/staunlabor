/**
 * Beside the picture of who goes with whom: the status, the list of whoever is
 * tapped, how many there are, and the figures.
 *
 * Apart from `matching-page.tsx`, which holds the state and the play, for the
 * size limits (Marcel, 2026-12-11).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures } from "@/shared/ui/widget";
import { nameOf } from "./matching-people";
import { isDone, placingNow, questions, sizeOf, type Setup, type Someone } from "./matching-state";
import { LEAST, MOST, NOBODY, otherSide, places, placings, rather, stable, type Side } from "./simulate/matching";

const useSay = () => {
  const { t } = useTranslation();
  const locale = useLocale();
  return (key: string, values: Record<string, number | string> = {}) =>
    t(
      `experiments.matching.play.${key}`,
      Object.fromEntries(
        Object.entries(values).map(([name, value]) => [
          name,
          typeof value === "number" ? formatNumber(value, 0, locale) : value,
        ]),
      ),
    );
};
type Say = ReturnType<typeof useSay>;

const names = (side: Side, all: readonly number[]) => all.map((who) => nameOf(side, who)).join(", ");

/** What the round of asking has come to. */
function roundStatus(say: Say, setup: Setup): string {
  const { ask, asking, open } = setup;
  if (!asking) return "";
  if (isDone(setup)) return say("status.done", { rounds: asking.rounds, asked: asking.asked });
  const free = asking.refused.flatMap((_, asker) => (asking.kept.includes(asker) ? [] : [asker]));
  if (open)
    return say("status.asking", {
      round: asking.rounds + 1,
      who: names(
        ask,
        questions(setup).map(([k]) => k),
      ),
    });
  return say("status.answered", { round: asking.rounds, who: names(ask, free) });
}

/** What the places given by hand have come to. */
function handStatus(say: Say, { wishes, hand }: Setup): string {
  const missing = hand.filter((firm) => firm === NOBODY).length;
  if (missing === hand.length) return say("status.start");
  const pairs = rather(wishes, hand);
  if (pairs.length === 1) {
    const [[apprentice, firm]] = pairs;
    return say("status.rather", { apprentice: nameOf("apprentices", apprentice), firm: nameOf("firms", firm) });
  }
  if (pairs.length) return say("status.rathers", { pairs: pairs.length });
  return missing ? say("status.going", { missing }) : say("status.solved");
}

/** The mean place of the partner on the lists of one side, over those who have one. */
function meanPlace(all: readonly number[]): number | null {
  const placed = all.filter((place) => place > 0);
  return placed.length ? placed.reduce((sum, place) => sum + place, 0) / placed.length : null;
}

/** The list of whoever is tapped: a press moves someone to its top. */
function ListEditor({ setup, onPrefer }: { setup: Setup; onPrefer: (someone: Someone, other: number) => void }) {
  const say = useSay();
  const { chosen, wishes } = setup;
  if (!chosen) return <p className="text-sm">{say("choose")}</p>;
  const across = otherSide(chosen.side);
  return (
    <div className="space-y-2">
      <p className="text-sm">{say(`chosen_${chosen.side}`, { name: nameOf(chosen.side, chosen.who) })}</p>
      <div className="flex flex-wrap gap-2">
        {wishes[chosen.side][chosen.who].map((other, k) => (
          <Button
            key={other}
            size="sm"
            variant="secondary"
            disabled={k === 0}
            aria-label={say(`first_${across}`, { name: nameOf(across, other) })}
            onClick={() => onPrefer(chosen, other)}
          >
            {nameOf(across, other)}
          </Button>
        ))}
      </div>
    </div>
  );
}

export function MatchingColumn({
  setup,
  onSize,
  onPrefer,
}: {
  setup: Setup;
  onSize: (n: number) => void;
  onPrefer: (someone: Someone, other: number) => void;
}) {
  const say = useSay();
  const { wishes, asking } = setup;
  const n = sizeOf(setup);
  const counts = useMemo(() => ({ all: placings(n).length, stable: stable(wishes).length }), [n, wishes]);
  const placing = placingNow(setup);
  const has = places(wishes, placing);
  const tile = (key: string, value: number | null, digits: number, note?: string) => ({
    key,
    label: say(key),
    value,
    digits,
    note,
  });
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {asking ? roundStatus(say, setup) : handStatus(say, setup)}
      </p>
      <ListEditor setup={setup} onPrefer={onPrefer} />
      <SliderField
        label={say("size")}
        unit=""
        value={n}
        min={LEAST}
        max={MOST}
        step={1}
        digits={0}
        onChange={(v) => onSize(Math.min(MOST, Math.max(LEAST, Math.round(v))))}
      />
      <Figures
        tiles={[
          tile("place_apprentices", meanPlace(has.apprentices), 1, say("place_note")),
          tile("place_firms", meanPlace(has.firms), 1, say("place_note")),
          ...(asking
            ? [tile("rounds", asking.rounds, 0), tile("asked", asking.asked, 0)]
            : [
                tile("placed", placing.filter((firm) => firm !== NOBODY).length, 0, say("placed_note", { n })),
                tile("rather", rather(wishes, placing).length, 0, say("rather_note")),
              ]),
        ]}
      />
      <p className="text-sm">{say("count", { n, all: counts.all, stable: counts.stable })}</p>
    </>
  );
}
