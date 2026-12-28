/**
 * The text below the four weights' play: `FourweightsModel`, `FourweightsComputed`, `FourweightsTrick`.
 *
 * Apart from `fourweights-page.tsx` (the size limits): the page holds the state and the play, `fourweights-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { StairView } from "./fourweights-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.fourweights.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.fourweights.${key}`), symbol };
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

export function FourweightsModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered}L = \sum_i d_i\,w_i \\ d_i \in \{-1,\,0,\,1\}\end{gathered}`}
        reads={p("model.balance")}
        symbols={[symbol("L", "L", "kg"), symbol("w_i", "wi", "kg"), symbol("d_i", "d")]}
      />
      <p>{p("model.balance_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered}w - R \le R + 1 \\ w \le 2R + 1\end{gathered}`}
        reads={p("model.next")}
        symbols={[symbol("R", "R", "kg"), symbol("w", "w", "kg")]}
      />
      <p>{p("model.next_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered}N_1 = 2^n - 1 \\ N_2 = \frac{3^n - 1}{2}\end{gathered}`}
        reads={p("model.count")}
        symbols={[symbol("N_1", "N1"), symbol("N_2", "N2"), symbol("n", "n")]}
      />
      <p>{p("model.count_numbers")}</p>
      <p>{p("model.unique")}</p>
      <Linked text={p("model.to_cards")} exhibit="binarycards" />
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function FourweightsComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.trial")}</p>
      <Equation
        tex={String.raw`\begin{gathered}L = 3q + r \\[4pt] \begin{aligned}20 &= 3\cdot 7 - 1 \\ 7 &= 3\cdot 2 + 1 \\ 2 &= 3\cdot 1 - 1 \\ 1 &= 3\cdot 0 + 1\end{aligned}\end{gathered}`}
        reads={p("computed.division")}
        symbols={[symbol("L", "L", "kg"), symbol("q", "q"), symbol("r", "r")]}
      />
      <p>{p("computed.digits")}</p>
      <Linked text={p("computed.to_coins")} exhibit="twelvecoins" />
    </>
  );
}

export function FourweightsTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.grow")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <StairView />
        <figcaption className="text-center text-caption text-muted">{p("stair.caption")}</figcaption>
      </figure>
      <p>{p("sweet.right_only")}</p>
    </>
  );
}
