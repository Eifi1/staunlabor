/**
 * The text below the hammer thrower's play: `HammerthrowModel`, `HammerthrowComputed`, `HammerthrowTrick`.
 *
 * Apart from `hammerthrow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `hammerthrow-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./hammerthrow-views";
import type { Throw } from "./simulate/hammerthrow";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.hammerthrow.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.hammerthrow.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function HammerthrowModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`F = \frac{m\,v^2}{r}`}
        reads={p("model.pull")}
        symbols={[symbol("F", "F", "N"), symbol("m", "m", "kg"), symbol("v", "v", "m/s"), symbol("r", "r", "m")]}
      />
      <p>{p("model.pull_numbers")}</p>
      <p>{p("model.measured")}</p>
      <Equation
        tex={String.raw`\begin{gathered} F = m\,\omega^2 r = M\,\omega^2 b \\ \Rightarrow\ b = \frac{m}{M}\,r \end{gathered}`}
        reads={p("model.centre")}
        symbols={[symbol(String.raw`\omega`, "omega", "rad/s"), symbol("M", "M", "kg"), symbol("b", "b", "m")]}
      />
      <p>{p("model.centre_numbers")}</p>
      <Linked text={p("model.wobble")} exhibit="wobble" />
      <p>{p("model.stand_intro")}</p>
      <Equation
        tex={String.raw`\tan\alpha = \frac{F}{M\,g}`}
        reads={p("model.stand")}
        symbols={[symbol(String.raw`\alpha`, "alpha", "°"), symbol("g", "g", "m/s²")]}
      />
      <p>{p("model.stand_numbers")}</p>
    </>
  );
}

export function HammerthrowComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`v_n^2 = v_0^2 + \frac{n}{N}\,(v_1^2 - v_0^2)`}
        reads={p("computed.turns")}
        symbols={[
          symbol("v_n", "vn", "m/s"),
          symbol("v_0", "v0", "m/s"),
          symbol("v_1", "v1", "m/s"),
          symbol("n", "n"),
          symbol("N", "N"),
        ]}
      />
      <p>{p("computed.time")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L &= \frac{v_1^2\cos\varphi}{g}\,(\sin\varphi + q) \\ q &= \sqrt{\sin^2\varphi + \frac{2 g h}{v_1^2}} \end{aligned}`}
        reads={p("computed.flight")}
        symbols={[
          symbol("L", "L", "m"),
          symbol(String.raw`\varphi`, "phi", "°"),
          symbol("h", "h", "m"),
          symbol("q", "q"),
        ]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HammerthrowTrick({ thrown }: { thrown: Throw | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.standing")}</p>
      {thrown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView thrown={thrown} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.speed")}</p>
    </>
  );
}
