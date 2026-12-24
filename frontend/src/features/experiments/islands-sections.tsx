/**
 * The text below the island's play: `IslandsModel`, `IslandsComputed`, `IslandsTrick`.
 *
 * Apart from `islands-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `islands-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./islands-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.islands.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.islands.${key}`), symbol };
}

/** A sentence that leads to another exhibit. */
function Leads({ words, to }: { words: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {words} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

/** The two lines, their crossing, and what the area and the distance do to them. */
function BalanceEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`I = i\,(P - S), \qquad E = e\,S`}
        reads={p("model.lines")}
        symbols={[
          symbol("I", "I", "1/a"),
          symbol("E", "E", "1/a"),
          symbol("P", "P"),
          symbol("S", "S"),
          symbol("i", "i", "1/a"),
          symbol("e", "e", "1/a"),
        ]}
      />
      <Equation
        tex={String.raw`S^* = \frac{i\,P}{i + e}`}
        reads={p("model.balance")}
        symbols={[symbol("S^*", "Sstar")]}
      />
      <Equation
        tex={String.raw`i = i_0\,e^{-d/D}, \qquad e = \frac{e_1}{\sqrt{A/A_1}}`}
        reads={p("model.rates")}
        symbols={[
          symbol("i_0", "i0", "1/a"),
          symbol("d", "d", "km"),
          symbol("D", "D", "km"),
          symbol("e_1", "e1", "1/a"),
          symbol("A", "A", "km²"),
          symbol("A_1", "A1", "km²"),
        ]}
      />
      <p>{p("model.far")}</p>
    </>
  );
}

/** How long it takes, and how much it goes on changing. */
function TimeEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} S(t) = S^* + (S_0 - S^*)\,e^{-(i + e)\,t} \\ t_{90} = \frac{\ln 10}{i + e} \end{gathered}`}
        reads={p("model.time")}
        symbols={[symbol("S(t)", "St"), symbol("S_0", "S0"), symbol("t", "t", "a"), symbol("t_{90}", "t90", "a")]}
      />
      <Equation
        tex={String.raw`\sigma = \sqrt{S^*\left(1 - \frac{S^*}{P}\right)}`}
        reads={p("model.scatter")}
        symbols={[symbol(String.raw`\sigma`, "sigma")]}
      />
      <p>{p("model.turnover")}</p>
      <p>{p("model.krakatau")}</p>
      <p>{p("model.wood")}</p>
    </>
  );
}

export function IslandsModel() {
  const { p } = useWords();
  return (
    <>
      <BalanceEquations />
      <TimeEquations />
      <Leads words={p("model.drift")} to="drift" />
      <Leads words={p("model.predator")} to="predator" />
    </>
  );
}

export function IslandsComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.dice")}</p>
      <Equation
        tex={String.raw`\begin{gathered} p_+ = \frac{i}{i + e}\left(1 - e^{-(i + e)}\right) \\[6pt] p_- = \frac{e}{i + e}\left(1 - e^{-(i + e)}\right) \end{gathered}`}
        reads={p("computed.year")}
        symbols={[symbol("p_+", "pplus"), symbol("p_-", "pminus"), symbol("i", "i_year"), symbol("e", "e_year")]}
      />
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.source")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function IslandsTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <Equation
        tex={String.raw`S = c\,A^{z}, \qquad 10^{0.30} = 2.0`}
        reads={p("sweet.rule")}
        symbols={[symbol("S", "S"), symbol("A", "A", "km²"), symbol("c", "c"), symbol("z", "z")]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.numbers")}</p>
      <p>{p("sweet.care")}</p>
    </>
  );
}
