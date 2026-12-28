/**
 * The text below the play with four pieces and a hole: `MissingsquareModel`, `MissingsquareComputed`, `MissingsquareTrick`.
 *
 * Apart from `missingsquare-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `missingsquare-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.missingsquare.symbols.${key}`),
    unit,
  });
  const sides = [symbol("b_1", "b1"), symbol("h_1", "h1"), symbol("b_2", "b2"), symbol("h_2", "h2")];
  return { p: (key: string) => t(`experiments.missingsquare.${key}`), symbol, sides };
}

export function MissingsquareModel() {
  const { p, symbol, sides } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`m_1 = \frac{h_1}{b_1}, \quad m_2 = \frac{h_2}{b_2}`}
        reads={p("model.slopes")}
        symbols={[symbol("m_1", "m1"), symbol("m_2", "m2"), ...sides]}
      />
      <p>{p("model.kink")}</p>
      <Equation
        tex={String.raw`A = \frac{b_1 h_1}{2} + \frac{b_2 h_2}{2} + b_2 h_1`}
        reads={p("model.area")}
        symbols={[symbol("A", "A"), ...sides]}
      />
      <Equation tex={String.raw`b_1 h_2 - b_2 h_1 = 1`} reads={p("model.rectangles")} symbols={sides} />
      <p>{p("model.answer")}</p>
    </>
  );
}

export function MissingsquareComputed() {
  const { p, symbol, sides } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`d = h_2 - b_2 \frac{H}{B} = \frac{1}{B}`}
        reads={p("computed.off")}
        symbols={[symbol("d", "d"), symbol("B", "B"), symbol("H", "H"), sides[2], sides[3]]}
      />
      <Equation
        tex={String.raw`S = 2 \cdot \frac{B\,d}{2} = 1`}
        reads={p("computed.strip")}
        symbols={[symbol("S", "S"), symbol("B", "B"), symbol("d", "d")]}
      />
      <Equation
        tex={String.raw`w = \frac{S\,k}{\sqrt{b^2 + h^2}}`}
        reads={p("computed.width")}
        symbols={[symbol("w", "w", "mm"), symbol("S", "S"), symbol("k", "k", "mm"), symbol("b", "b"), symbol("h", "h")]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function MissingsquareTrick() {
  const { t } = useTranslation();
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.fibonacci")}</p>
      <p>{p("sweet.larger")}</p>
      <p>{p("sweet.history")}</p>
      <p>
        {p("sweet.golden")}{" "}
        <TextLink href={exhibitEntry("goldenratio").path}>{t("experiments.exhibits.goldenratio.title")}</TextLink>
      </p>
    </>
  );
}
