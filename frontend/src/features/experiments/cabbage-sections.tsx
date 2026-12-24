/**
 * The text below the play of red and blue cabbage: `CabbageModel`, `CabbageComputed`, `CabbageTrick`.
 *
 * Apart from `cabbage-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `cabbage-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { GreenView } from "./cabbage-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.cabbage.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.cabbage.${key}`), symbol };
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

export function CabbageModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\frac{x_i}{x_{i-1}} = 10^{\,\mathrm{pH} - \mathrm{p}K_i}, \qquad i = 1, 2, 3`}
        reads={p("model.ratio")}
        symbols={[
          symbol("x_i", "x"),
          symbol("i", "i"),
          symbol(String.raw`\mathrm{pH}`, "pH"),
          symbol(String.raw`\mathrm{p}K_i`, "pK"),
        ]}
      />
      <p>{p("model.steps")}</p>
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`\frac{I}{I_0} = 10^{-c\,\ell\,(x_0\varepsilon_0 + x_1\varepsilon_1 + x_2\varepsilon_2 + x_3\varepsilon_3)}`}
        reads={p("model.light")}
        symbols={[
          symbol("I", "I", "W/m²"),
          symbol("I_0", "I0", "W/m²"),
          symbol("c", "c", "mol/L"),
          symbol(String.raw`\ell`, "l", "cm"),
          symbol("x_i", "x"),
          symbol(String.raw`\varepsilon_i`, "eps", "L/(mol·cm)"),
        ]}
      />
      <p>{p("model.light_numbers")}</p>
      <p>{p("model.fading")}</p>
      <Linked text={p("model.titration")} exhibit="titration" />
      <Linked text={p("model.buffer")} exhibit="buffer" />
    </>
  );
}

export function CabbageComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} x_i = \frac{r_i}{r_0 + r_1 + r_2 + r_3} \\ r_0 = 1, \quad r_i = r_{i-1}\,10^{\,\mathrm{pH} - \mathrm{p}K_i} \end{gathered}`}
        reads={p("computed.shares")}
        symbols={[
          symbol("x_i", "x"),
          symbol("r_i", "r"),
          symbol(String.raw`\mathrm{pH}`, "pH"),
          symbol(String.raw`\mathrm{p}K_i`, "pK"),
        ]}
      />
      <Equation
        tex={String.raw`\varepsilon_i(\nu) = \hat\varepsilon_i \cdot 2^{-\left((\nu - \nu_i)/w_i\right)^2}, \quad \nu = \frac{1}{\lambda}`}
        reads={p("computed.band")}
        symbols={[
          symbol(String.raw`\varepsilon_i`, "eps", "L/(mol·cm)"),
          symbol(String.raw`\hat\varepsilon_i`, "eps_most", "L/(mol·cm)"),
          symbol(String.raw`\nu`, "nu", "1/cm"),
          symbol(String.raw`\nu_i`, "nu_i", "1/cm"),
          symbol("w_i", "w", "1/cm"),
          symbol(String.raw`\lambda`, "lambda", "cm"),
        ]}
      />
      <p>{p("computed.measured")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.held")}</p>
      <p>{p("computed.liquids")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The answer in words, and the green taken apart. */
export function CabbageTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.green")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <GreenView />
        <figcaption className="text-center text-caption text-muted">{p("green.caption")}</figcaption>
      </figure>
      <p>{p("sweet.steps")}</p>
      <p>{p("sweet.real")}</p>
    </>
  );
}
