/**
 * The text below the play of the thread from two liquids: `NylonropeModel`, `NylonropeComputed`, `NylonropeTrick`.
 *
 * Apart from `nylonrope-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `nylonrope-views.tsx` the drawings.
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
    meaning: t(`experiments.nylonrope.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.nylonrope.${key}`), symbol };
}

/** A sentence that ends in another exhibit's title, linked. */
function Linked({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function NylonropeModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.chain")}</p>
      <p>{p("model.acid")}</p>
      <Equation
        tex={String.raw`n = \min\!\left(\frac{m_S}{M_S},\ \frac{m_D}{z\,M_D}\right)`}
        reads={p("model.links")}
        symbols={[
          symbol("n", "n", "mol"),
          symbol("m_S", "mS", "g"),
          symbol("M_S", "MS", "g/mol"),
          symbol("m_D", "mD", "g"),
          symbol("M_D", "MD", "g/mol"),
          symbol("z", "z"),
        ]}
      />
      <Equation
        tex={String.raw`L = \frac{n\,M}{\tau}`}
        reads={p("model.length")}
        symbols={[
          symbol("L", "L", "m"),
          symbol("n", "n", "mol"),
          symbol("M", "M", "g/mol"),
          symbol(String.raw`\tau`, "tau", "g/m"),
        ]}
      />
      <Linked text={p("model.link_polymer")} to="polymer" />
      <p>{p("model.factory")}</p>
      <p>{p("model.history")}</p>
      <Linked text={p("model.link_spidersilk")} to="spidersilk" />
    </>
  );
}

export function NylonropeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.start")}</p>
      <p>{p("computed.measured")}</p>
      <Equation
        tex={String.raw`\sigma = 28.9 + 39.7\,(\lambda - 1)`}
        reads={p("computed.strength")}
        symbols={[symbol(String.raw`\sigma`, "sigma", "MPa"), symbol(String.raw`\lambda`, "lambda")]}
      />
      <p>{p("computed.weak")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \overline{\cos^2\theta} = \frac{\lambda^3}{k^2}\left(1 - \frac{\arctan k}{k}\right) \\ k = \sqrt{\lambda^3 - 1} \\ f = \tfrac{1}{2}\left(3\,\overline{\cos^2\theta} - 1\right) \end{gathered}`}
        reads={p("computed.aligned")}
        symbols={[
          symbol("f", "f"),
          symbol(String.raw`\theta`, "theta", "°"),
          symbol(String.raw`\lambda`, "lambda"),
          symbol("k", "k"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function NylonropeTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.skin")}</p>
      <p>{p("sweet.even")}</p>
      <p>{p("sweet.drawn")}</p>
      <Equation
        tex={String.raw`\begin{gathered} A = \frac{\tau}{\rho\,\lambda} \\ F = \sigma\,A \end{gathered}`}
        reads={p("sweet.load")}
        symbols={[
          symbol("A", "A", "m²"),
          symbol(String.raw`\tau`, "tau_kg", "kg/m"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol(String.raw`\lambda`, "lambda"),
          symbol("F", "F", "N"),
          symbol(String.raw`\sigma`, "sigma_pa", "Pa"),
        ]}
      />
      <p>{p("sweet.numbers")}</p>
    </>
  );
}
