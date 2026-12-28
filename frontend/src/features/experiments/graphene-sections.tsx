/**
 * The text below the play on the sheet one atom thick: `GrapheneModel`, `GrapheneComputed`, `GrapheneTrick`. The page holds the state and
 * the play, `graphene-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./graphene-views";

/** The page's words, and a symbol with its meaning. */
function useWords() {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.graphene.${key}`);
  return { p, symbol: (tex: string, key: string, unit?: string) => ({ tex, meaning: p(`symbols.${key}`), unit }) };
}

export function GrapheneModel() {
  const { p, symbol } = useWords();
  const alpha = symbol(String.raw`\alpha`, "alpha");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\pi\alpha = \frac{e^2}{4\,\varepsilon_0\,\hbar\,c}`}
        reads={p("model.number")}
        symbols={[
          alpha,
          symbol("e", "e", "A·s"),
          symbol(String.raw`\varepsilon_0`, "eps", "A·s/(V·m)"),
          symbol(String.raw`\hbar`, "hbar", "J·s"),
          symbol("c", "c", "m/s"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} T &= \frac{1}{(1 + \pi\alpha/2)^2} \\ A &= \pi\alpha\,T \\ R &= \Bigl(\frac{\pi\alpha}{2}\Bigr)^2 T \end{aligned}`}
        reads={p("model.one")}
        symbols={[symbol("T", "T"), symbol("A", "A"), symbol("R", "R"), alpha]}
      />
      <p>{p("model.one_numbers")}</p>
      <Equation
        tex={String.raw`m = \frac{2\,m_C}{\tfrac{3}{2}\sqrt{3}\,a^2}`}
        reads={p("model.mass")}
        symbols={[symbol("m", "m", "mg/m²"), symbol("m_C", "mC", "mg"), symbol("a", "a", "m")]}
      />
      <p>{p("model.mass_numbers")}</p>
    </>
  );
}

export function GrapheneComputed() {
  const { p, symbol } = useWords();
  const fields = [symbol("E", "E"), symbol("H", "H")];
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} H_J &= H + \pi\alpha\,E \\ E' &= E\cos\delta - i\,H_J\sin\delta \\ H' &= H_J\cos\delta - i\,E\sin\delta \\ \delta &= 2\pi d/\lambda \end{aligned}`}
        reads={p("computed.march")}
        symbols={[
          ...fields,
          symbol("H_J", "Hj"),
          symbol("E',\\ H'", "next"),
          symbol(String.raw`\alpha`, "alpha"),
          symbol("i", "i"),
          symbol(String.raw`\delta`, "delta"),
          symbol("d", "d", "nm"),
          symbol(String.raw`\lambda`, "lambda", "nm"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} T &= \frac{4}{|E + H|^2} \\ R &= \Bigl|\frac{E - H}{E + H}\Bigr|^2 \\ A &= 1 - T - R \end{aligned}`}
        reads={p("computed.shares")}
        symbols={[symbol("T", "T"), symbol("R", "R"), symbol("A", "A"), ...fields]}
      />
      <p>{p("computed.steps_said")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["diamond", "oilfilm", "contrastchart"];

export function GrapheneTrick() {
  const { t } = useTranslation();
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.number")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.half")}</p>
      <p>{p("sweet.shine")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {p(`sweet.${exhibit}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
