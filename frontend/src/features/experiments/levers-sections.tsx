/**
 * The text below the levers' play: `LeversModel`, `LeversComputed`, `LeversTrick`.
 *
 * Apart from `levers-page.tsx` (the size limits): the page holds the state and the play, `levers-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TradeChart } from "./levers-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.levers.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.levers.${key}`), symbol };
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

export function LeversModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`F\,a = N\,b`}
        reads={p("model.force")}
        symbols={[symbol("F", "F", "N"), symbol("a", "a", "cm"), symbol("N", "N", "N"), symbol("b", "b", "cm")]}
      />
      <p>{p("model.force_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered}\frac{s_a}{a} = \frac{s_b}{b} \\ F\,s_a = N\,s_b\end{gathered}`}
        reads={p("model.way")}
        symbols={[symbol("s_a", "sa", "mm"), symbol("s_b", "sb", "mm")]}
      />
      <p>{p("model.way_numbers")}</p>
      <p>{p("model.first")}</p>
      <p>{p("model.second")}</p>
      <Linked text={p("model.to_wheelbarrow")} exhibit="wheelbarrow" />
      <p>{p("model.third")}</p>
      <Linked text={p("model.to_forearm")} exhibit="forearm" />
      <Equation
        tex={String.raw`\begin{gathered}J_1 = N + F \\ J_{2,3} = |N - F|\end{gathered}`}
        reads={p("model.joint")}
        symbols={[symbol("J_1", "J1", "N"), symbol("J_{2,3}", "J23", "N")]}
      />
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function LeversComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{gathered}N = F\,\frac{a}{b} \\ s_b = s_a\,\frac{b}{a} \\ F_W = W\,\frac{b}{a}\end{gathered}`}
        reads={p("computed.solved")}
        symbols={[
          symbol("N", "N", "N"),
          symbol("F", "F", "N"),
          symbol("a", "a", "cm"),
          symbol("b", "b", "cm"),
          symbol("s_a", "sa", "mm"),
          symbol("s_b", "sb", "mm"),
          symbol("F_W", "FW", "N"),
          symbol("W", "W", "N"),
        ]}
      />
      <p>{p("computed.browser")}</p>
    </>
  );
}

export function LeversTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.order")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TradeChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
      </figure>
      <p>{p("sweet.why")}</p>
    </>
  );
}
