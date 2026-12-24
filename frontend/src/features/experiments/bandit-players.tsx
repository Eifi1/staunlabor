/**
 * A hundred players of each rule that need not know the coins beforehand, ten thousand coins each, at a press.
 *
 * Apart from `bandit-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Three million coins take a
 * moment, so nothing is played before the reader asks for it, and another setting of the machines clears it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@eifi1/ui-kit";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { PlayersChart } from "./bandit-views";
import { bounds, LONG_RUN, players, type Chances } from "./simulate/bandit";

export function BanditPlayers({
  chanceA,
  chanceB,
  seed,
  count,
  onRun,
}: {
  chanceA: number;
  chanceB: number;
  seed: number;
  /** How many players have been asked for; none at first. */
  count: number;
  onRun: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bandit.players.${key}`);
  const found = useMemo(() => {
    if (count === 0) return null;
    const chances: Chances = [chanceA, chanceB];
    return {
      greedy: players("greedy", chances, seed, count),
      epsilon: players("epsilon", chances, seed, count),
      ucb: players("ucb", chances, seed, count),
      bounds: bounds(chances, LONG_RUN),
    };
  }, [chanceA, chanceB, seed, count]);
  const end = (waste: readonly number[]) => waste[waste.length - 1];
  const rule = (key: string) => t(`experiments.bandit.round.rules.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" disabled={count > 0} onClick={onRun}>
          {p("run")}
        </Button>
      }
    >
      {found === null ? (
        <p className="text-sm text-secondary">{p("empty")}</p>
      ) : (
        <div className="space-y-3">
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PlayersChart waste={{ greedy: found.greedy.waste, epsilon: found.epsilon.waste, ucb: found.ucb.waste }} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <Figures
            title={p("after")}
            tiles={[
              { key: "greedy", label: rule("greedy"), value: end(found.greedy.waste), digits: 0 },
              { key: "epsilon", label: rule("epsilon"), value: end(found.epsilon.waste), digits: 0 },
              { key: "ucb", label: rule("ucb"), value: end(found.ucb.waste), digits: 0 },
              {
                key: "stuck",
                label: p("stuck"),
                value: 100 * found.greedy.stuck,
                digits: 0,
                unit: "%",
                note: p("stuck_note"),
              },
              { key: "ceiling", label: p("ceiling"), value: found.bounds.ceiling, digits: 0, note: p("ceiling_note") },
              { key: "floor", label: p("floor"), value: found.bounds.floor, digits: 0, note: p("floor_note") },
            ]}
          />
        </div>
      )}
    </WidgetCard>
  );
}
