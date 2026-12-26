/**
 * An unknown sample before the detector (`gammaspec`): the reader sees a spectrum and says what it comes from. Apart from
 * `gammaspec-page.tsx`, whose setting it leaves alone. The order is fixed, not drawn; nothing is counted or kept.
 */

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button } from "@eifi1/ui-kit";
import { WidgetCard } from "@/shared/ui/widget";
import { SpectrumView } from "./gammaspec-views";
import { IconAction } from "./play-controls";
import { CRYSTALS, SAMPLE_KINDS, type Look, type SampleKind } from "./simulate/gammaspec";

const ROUNDS: readonly SampleKind[] = ["granite", "cobalt", "banana", "smoke", "bolete"];
/** Few enough that the spectrum is still ragged, as a short measurement's is. */
const COUNTED = 4000;

export function GammaGuess() {
  const { t } = useTranslation();
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<SampleKind | null>(null);
  const g = (key: string) => t(`experiments.gammaspec.guess.${key}`);
  const sample = ROUNDS[round];
  const look = useMemo<Look>(
    () => ({ sample, crystal: "nai", blur_pct: CRYSTALS.nai.blur_pct, counts: COUNTED, mark_kev: 661.7 }),
    [sample],
  );
  const next = () => {
    setRound((round + 1) % ROUNDS.length);
    setPicked(null);
  };
  const said = picked === null ? g("ask") : picked === sample ? g(`because.${sample}`) : g("wrong");
  return (
    <WidgetCard
      title={g("title")}
      hint={g("hint")}
      actions={<IconAction icon={Shuffle} label={g("other")} variant="secondary" onClick={next} />}
    >
      <div className="mx-auto w-full max-w-2xl space-y-3">
        <SpectrumView look={look} marked={false} label={g("view")} />
        <div role="group" aria-label={g("title")} className="flex flex-wrap justify-center gap-2">
          {SAMPLE_KINDS.map((kind) => (
            <Button
              key={kind}
              size="sm"
              variant={picked === kind ? "default" : "secondary"}
              aria-pressed={picked === kind}
              onClick={() => setPicked(kind)}
            >
              {t(`experiments.gammaspec.play.${kind}`)}
            </Button>
          ))}
        </div>
        <p className="text-center text-sm font-medium text-primary" aria-live="polite">
          {said}
        </p>
      </div>
    </WidgetCard>
  );
}
