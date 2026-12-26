/**
 * The text below the play of the milked atoms: `AtommilkModel`, `AtommilkComputed`, `AtommilkTrick`.
 *
 * Apart from `atommilk-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `atommilk-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { GrowthView } from "./atommilk-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.atommilk.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.atommilk.${key}`), symbol };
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

export function AtommilkModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.kinds")}</p>
      <Linked text={p("model.chance")} exhibit="decay" />
      <Equation
        tex={String.raw`A_1 = A_0\cdot 2^{-t/T_1}`}
        reads={p("model.mother")}
        symbols={[
          symbol("A_1", "A1", "GBq"),
          symbol("A_0", "A0", "GBq"),
          symbol("t", "t", "h"),
          symbol("T_1", "T1", "h"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{\mathrm{d}N_2}{\mathrm{d}t} = p\,A_1 - A_2, \quad A_2 = \lambda_2 N_2`}
        reads={p("model.balance")}
        symbols={[
          symbol("N_2", "N2"),
          symbol("p", "p"),
          symbol("A_1", "A1", "GBq"),
          symbol("A_2", "A2", "GBq"),
          symbol(String.raw`\lambda_2`, "lambda2", "1/s"),
          symbol("t", "seconds", "s"),
        ]}
      />
      <p>{p("model.wash")}</p>
      <p>{p("model.often")}</p>
      <Linked text={p("model.chain")} exhibit="decaychain" />
    </>
  );
}

export function AtommilkComputed() {
  const { p, symbol } = useWords();
  const rates = symbol(String.raw`\lambda_1,\ \lambda_2`, "lambdas", "1/h");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} A_2 &= p\,A_\mathrm{m}\,q\,\bigl(e^{-\lambda_1 w} - e^{-\lambda_2 w}\bigr) \\ q &= \frac{\lambda_2}{\lambda_2 - \lambda_1} \end{aligned}`}
        reads={p("computed.solution")}
        symbols={[
          symbol("A_2", "A2", "GBq"),
          symbol("p", "p"),
          symbol(String.raw`A_\mathrm{m}`, "Am", "GBq"),
          symbol("q", "q"),
          rates,
          symbol("w", "w", "h"),
        ]}
      />
      <Equation
        tex={String.raw`w^{*} = \frac{\ln(\lambda_2/\lambda_1)}{\lambda_2 - \lambda_1}`}
        reads={p("computed.best")}
        symbols={[symbol("w^{*}", "best", "h"), rates]}
      />
      <p>{p("computed.atoms")}</p>
      <p>{p("computed.data")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function AtommilkTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.balance")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <GrowthView />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`A_2(w^{*}) = p\,A_1(w^{*})`}
        reads={p("sweet.equal")}
        symbols={[
          symbol("w^{*}", "best", "h"),
          symbol("A_2", "A2", "GBq"),
          symbol("p", "p"),
          symbol("A_1", "A1", "GBq"),
        ]}
      />
      <p>{p("sweet.flat")}</p>
      <p>{p("sweet.week")}</p>
    </>
  );
}
