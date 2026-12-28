/**
 * The text below the play of the page of white that is not a pure light: `NewtonprismModel`, `NewtonprismComputed`, `NewtonprismTrick`.
 *
 * Apart from `newtonprism-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `newtonprism-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.newtonprism.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.newtonprism.${key}`), symbol };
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

export function NewtonprismModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.glass")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \sin i &= n \sin r \\ \sin i' &= n \sin(A - r) \\ \delta &= i + i' - A \end{aligned}`}
        reads={p("model.turned")}
        symbols={[
          symbol("i", "i", "°"),
          symbol("n", "n"),
          symbol("r", "r", "°"),
          symbol("i'", "out", "°"),
          symbol("A", "A", "°"),
          symbol(String.raw`\delta`, "delta", "°"),
        ]}
      />
      <p>{p("model.second")}</p>
      <p>{p("model.band")}</p>
      <Linked text={p("model.white")} exhibit="shadows" />
      <Linked text={p("model.link_rainbow")} exhibit="rainbow" />
    </>
  );
}

export function NewtonprismComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.index")}</p>
      <Equation
        tex={String.raw`n^2 = 1 + \sum_{k=1}^{3} \frac{B_k\,\lambda^2}{\lambda^2 - C_k}`}
        reads={p("computed.sellmeier")}
        symbols={[
          symbol("n", "n"),
          symbol(String.raw`\lambda`, "lambda", "µm"),
          symbol("B_k", "B"),
          symbol("C_k", "C", "µm²"),
        ]}
      />
      <p>{p("computed.room")}</p>
      <Equation
        tex={String.raw`x = L \tan(\delta - \delta_m)`}
        reads={p("computed.place")}
        symbols={[
          symbol("x", "x", "mm"),
          symbol("L", "L", "mm"),
          symbol(String.raw`\delta`, "delta", "°"),
          symbol(String.raw`\delta_m`, "dm", "°"),
        ]}
      />
      <p>{p("computed.colours")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function NewtonprismTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.newton")}</p>
      <p>{p("sweet.eye")}</p>
      <Linked text={p("sweet.link_star")} exhibit="starspectrum" />
    </>
  );
}
