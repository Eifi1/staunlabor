/**
 * The text below the leaning coin's play: `LeaningcoinModel`, `LeaningcoinComputed`, `LeaningcoinTrick`.
 *
 * Apart from `leaningcoin-page.tsx` (the size limits): the page holds the state and the play, `leaningcoin-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BendChart } from "./leaningcoin-views";
import type { Setup } from "./simulate/leaningcoin";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.leaningcoin.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.leaningcoin.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function LeaningcoinModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\dot\Omega\,\cos\theta = 2\,\dot\theta\,(\omega + \Omega\,\sin\theta)`}
        reads={p("model.turn")}
        symbols={[
          symbol(String.raw`\theta`, "theta", "rad"),
          symbol(String.raw`\dot\theta`, "tilt", "rad/s"),
          symbol(String.raw`\Omega`, "Omega", "rad/s"),
          symbol(String.raw`\dot\Omega`, "dOmega", "rad/s²"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned}\tfrac54\,\ddot\theta ={}& \frac{g}{a}\,\sin\theta - \tfrac32\,\omega\,\Omega\,\cos\theta \\ &- \tfrac14\,\Omega^2\,\sin\theta\,\cos\theta\end{aligned}`}
        reads={p("model.hold")}
        symbols={[
          symbol(String.raw`\ddot\theta`, "ddtheta", "rad/s²"),
          symbol("g", "g", "m/s²"),
          symbol("a", "a", "m"),
        ]}
      />
      <p>{p("model.rail")}</p>
      <Linked text={p("model.to_gyroscope")} exhibit="gyroscope" />
      <Linked text={p("model.to_countersteer")} exhibit="countersteer" />
      <p>{p("model.circle_intro")}</p>
      <Equation
        tex={String.raw`\tan\theta = \frac{v^2}{g\,b}\left(\frac32 + \frac{a\,\sin\theta}{4\,b}\right)`}
        reads={p("model.circle")}
        symbols={[symbol("v", "v", "m/s"), symbol("b", "b", "m")]}
      />
      <p>{p("model.circle_numbers")}</p>
      <p>{p("model.upright_intro")}</p>
      <Equation
        tex={String.raw`v > \sqrt{\frac{g\,a}{3}}`}
        reads={p("model.upright")}
        symbols={[symbol("v", "v", "m/s"), symbol("g", "g", "m/s²"), symbol("a", "a", "m")]}
      />
      <p>{p("model.upright_numbers")}</p>
      <Linked text={p("model.to_disk")} exhibit="disk" />
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function LeaningcoinComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.loop")}</p>
      <Equation
        tex={String.raw`\tfrac32\,\dot\omega = \dot\theta\,\Omega\,\cos\theta - \tfrac32\,s\,\omega`}
        reads={p("computed.spin")}
        symbols={[
          symbol(String.raw`\dot\omega`, "domega", "rad/s²"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol("s", "s", "1/s"),
        ]}
      />
      <p>{p("computed.grip")}</p>
    </>
  );
}

export function LeaningcoinTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BendChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("bends.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
