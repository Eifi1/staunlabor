/**
 * The game of the exhibit "Which one is Bouba?": eight made-up words, each to be given to one of two shapes, from the port's deal. What
 * the visitor chose stays in this component; at the end it hands the count on to the survey's card.
 */

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { WidgetCard } from "@/shared/ui/widget";
import { useNoises } from "./boubakiki-sound";
import { GameView } from "./boubakiki-views";
import { IconAction, RestartButton, SoundSwitch } from "./play-controls";
import { deal, figures, ROUNDS, type Noise, type Round } from "./simulate/boubakiki";
import { SIDE } from "./stage";

const NOISE_KEYS: readonly Noise[] = ["low", "high"];
/** How long the preview shows a word, s. */
const PREVIEW_S = 3;

/** How many choices go with the words' sounds: the round shape for a round word, the spiky one for a spiky one. */
const agreeing = (rounds: readonly Round[], lefts: readonly boolean[]) =>
  lefts.filter((left, i) => (left === rounds[i].round_left) === rounds[i].sounds_round).length;

/** The game's line: which word is asked, or at the end how the choices stand against guessing. */
function useGameLine(rounds: readonly Round[], lefts: readonly boolean[]): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values: Record<string, string>) => t(`experiments.boubakiki.game.status.${key}`, values);
  const all = String(ROUNDS);
  if (lefts.length < ROUNDS)
    return say("ask", { round: String(lefts.length + 1), all, word: rounds[lefts.length].word });
  const matches = agreeing(rounds, lefts);
  const here = figures({ people: ROUNDS, matches, chance: 0.5 });
  const turned = figures({ people: ROUNDS, matches: ROUNDS - matches, chance: 0.5 });
  const values = { matches: String(matches), all };
  if (matches >= here.needed) return say("agrees", { ...values, guess: formatNumber(here.guessing_pct, 1, locale) });
  if (ROUNDS - matches >= here.needed) {
    return say("turned", { ...values, guess: formatNumber(turned.guessing_pct, 1, locale) });
  }
  return say("mixed", values);
}

export function BoubakikiGame({
  seed: first,
  onOver,
}: {
  seed: number;
  onOver: (matches: number, of: number) => void;
}) {
  const { t } = useTranslation();
  const [seed, setSeed] = useState(first);
  const [lefts, setLefts] = useState<readonly boolean[]>([]);
  const [on, setOn] = useState(false);
  const { available, play } = useNoises(on);
  const rounds = useMemo(() => deal(seed), [seed]);
  const line = useGameLine(rounds, lefts);
  const over = lefts.length >= ROUNDS;
  const g = (key: string) => t(`experiments.boubakiki.game.${key}`);

  const choose = (left: boolean) => {
    if (over) return;
    const next = [...lefts, left];
    setLefts(next);
    if (next.length === ROUNDS) onOver(agreeing(rounds, next), ROUNDS);
  };

  return (
    <WidgetCard
      title={g("title")}
      hint={g("hint")}
      actions={
        <>
          <RestartButton disabled={lefts.length === 0} onClick={() => setLefts([])} />
          <IconAction
            icon={Shuffle}
            label={g("again")}
            variant="secondary"
            onClick={() => {
              setSeed((seed + 1) >>> 0);
              setLefts([]);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <GameView rounds={rounds} lefts={lefts} onChoose={choose} />
            <figcaption className="text-center text-caption text-muted">
              {g(over ? "caption_over" : "caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p role="status" className="text-sm font-medium text-primary">
            {line}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" disabled={over} onClick={() => choose(true)}>
              {g("left")}
            </Button>
            <Button variant="secondary" disabled={over} onClick={() => choose(false)}>
              {g("right")}
            </Button>
          </div>
          <SoundSwitch checked={on} onChange={setOn} available={available} hint={g("sound_hint")} />
          <div className="flex flex-wrap gap-2">
            {NOISE_KEYS.map((noise) => (
              <Button key={noise} size="sm" variant="secondary" disabled={!on} onClick={() => play(noise)}>
                {g(`noises.${noise}`)}
              </Button>
            ))}
          </div>
          <p className="text-caption text-muted">{g("private")}</p>
        </div>
      </div>
    </WidgetCard>
  );
}

/** One word after another with its two shapes, nothing chosen, for the overview. */
export function BoubakikiRounds({ seed, paused }: { seed: number; paused: boolean }) {
  const [clock, setClock] = useState(0);
  useFrameLoop(!paused, (dt) => setClock((s) => s + dt));
  const rounds = useMemo(() => deal(seed), [seed]);
  const at = Math.floor(clock / PREVIEW_S) % ROUNDS;
  // As if every round before had been played: only how many matters to the drawing.
  return <GameView rounds={rounds} lefts={rounds.slice(0, at).map(() => true)} />;
}
