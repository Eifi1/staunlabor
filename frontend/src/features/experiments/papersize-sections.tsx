/**
 * The text below the play of the paper sizes: `PapersizeModel`, `PapersizeComputed`, `PapersizeTrick`.
 *
 * Apart from `papersize-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `papersize-views.tsx` the drawings.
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
    meaning: t(`experiments.papersize.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.papersize.${key}`), symbol };
}

export function PapersizeModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`v' = \frac{a}{b/2} = \frac{2}{v}`}
        reads={p("model.half")}
        symbols={[symbol("v'", "vnew"), symbol("a", "a", "mm"), symbol("b", "b", "mm"), symbol("v", "v")]}
      />
      <p>{p("model.twice")}</p>
      <Equation
        tex={String.raw`v = \frac{2}{v} \;\Rightarrow\; v = \sqrt{2}`}
        reads={p("model.root")}
        symbols={[symbol("v", "v")]}
      />
      <p>{p("model.size")}</p>
      <p>{p("model.answer")}</p>
    </>
  );
}

export function PapersizeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} a_n &= 2^{-\frac{1}{4} - \frac{n}{2}} \\ b_n &= 2^{\frac{1}{4} - \frac{n}{2}} \end{aligned}`}
        reads={p("computed.sides")}
        symbols={[symbol("a_n", "an", "m"), symbol("b_n", "bn", "m"), symbol("n", "n")]}
      />
      <p>{p("computed.rounding")}</p>
      <Equation
        tex={String.raw`f = \min\left(\frac{v}{2},\, \frac{1}{v}\right)`}
        reads={p("computed.factor")}
        symbols={[symbol("f", "f"), symbol("v", "v")]}
      />
      <Equation
        tex={String.raw`\ell = 1 - 2f^2`}
        reads={p("computed.blank")}
        symbols={[symbol(String.raw`\ell`, "blank"), symbol("f", "f")]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PapersizeTrick() {
  const { t } = useTranslation();
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.simple")}</p>
      <p>{p("sweet.weight")}</p>
      <p>{p("sweet.letter")}</p>
      <p>{p("sweet.history")}</p>
      <p>
        {p("sweet.link_golden")}{" "}
        <TextLink href={exhibitEntry("goldenratio").path}>{t("experiments.exhibits.goldenratio.title")}</TextLink>
      </p>
    </>
  );
}
