/**
 * The second card of three letters, one building block, `LotteryCard`: codes
 * dealt out at random, heaped up by what a wrong letter costs in them, against
 * the real one. Apart from `codon-page.tsx` from the first line (the size
 * limits, Marcel, 2026-12-11).
 */

import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { HeapView } from "./codon-views";
import { IconAction, RestartButton } from "./play-controls";
import { DRAWS, heap, MOST_ROUNDS, NATURAL } from "./simulate/codon";
import { SIDE } from "./stage";

export function LotteryCard({ rounds, onRounds }: { rounds: number; onRounds: (rounds: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const h = (key: string, o?: Record<string, string>) => t(`experiments.codon.heap.${key}`, o);
  const n = (value: number) => formatNumber(value, 0, locale);
  // The port keeps the rounds drawn, so another press draws one more, not all of them again.
  const pile = heap(rounds);
  return (
    <WidgetCard
      title={h("title")}
      hint={h("hint")}
      actions={
        <>
          <RestartButton onClick={() => onRounds(1)} disabled={rounds === 1} />
          <IconAction
            icon={Dices}
            variant="secondary"
            label={h("more", { n: n(DRAWS) })}
            disabled={rounds >= MOST_ROUNDS}
            onClick={() => onRounds(rounds + 1)}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <HeapView heap={pile} />
            <figcaption className="text-center text-caption text-muted">{h("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {pile.better > 0
              ? h("some", { better: n(pile.better), drawn: n(pile.drawn) })
              : h("none", { drawn: n(pile.drawn) })}
          </p>
          <Figures
            tiles={[
              { key: "real", label: h("real_tile"), value: NATURAL, digits: 2 },
              { key: "mean", label: h("mean_tile"), value: pile.total / pile.drawn, digits: 2 },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
