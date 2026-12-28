/**
 * The text below the play of the drilled bar's page: `HollowwireModel`, `HollowwireComputed`, `HollowwireTrick`.
 *
 * Apart from `hollowwire-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `hollowwire-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

const DELTA = String.raw`\delta`;
const RHO = String.raw`\varrho`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.hollowwire.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.hollowwire.${key}`), symbol };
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

export function HollowwireModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\delta = \sqrt{\frac{\varrho}{\pi\,f\,\mu_0}}`}
        reads={p("model.skin")}
        symbols={[
          symbol(DELTA, "delta", "m"),
          symbol(RHO, "rho", "Ω·m"),
          symbol("f", "f", "Hz"),
          symbol(String.raw`\mu_0`, "mu", "V·s/(A·m)"),
        ]}
      />
      <p>{p("model.sizes")}</p>
      <Equation
        tex={String.raw`R \approx \frac{\varrho\,\ell}{\pi\,(D - \delta)\,\delta}`}
        reads={p("model.layer")}
        symbols={[
          symbol("R", "R", "Ω"),
          symbol(RHO, "rho", "Ω·m"),
          symbol(String.raw`\ell`, "l", "m"),
          symbol("D", "D", "m"),
          symbol(DELTA, "delta", "m"),
        ]}
      />
      <p>{p("model.strands")}</p>
    </>
  );
}

export function HollowwireComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} J' = \frac{Q}{x}, \qquad Q' = 2i\,x\,J \\ Q(x_0) = 0 \end{gathered}`}
        reads={p("computed.system")}
        symbols={[
          symbol("J", "J", "A/m²"),
          symbol("Q", "Q", "A/m²"),
          symbol("x", "x"),
          symbol("x_0", "x0"),
          symbol("i", "i"),
        ]}
      />
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`\frac{R}{R_0} = \operatorname{Re}\left(\frac{i\,X^2 J}{Q}\right)`}
        reads={p("computed.ratio")}
        symbols={[
          symbol("R", "R", "Ω"),
          symbol("R_0", "R0", "Ω"),
          symbol("X", "X"),
          symbol("J", "J", "A/m²"),
          symbol("Q", "Q", "A/m²"),
          symbol("i", "i"),
        ]}
      />
      <p>{p("computed.compared")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HollowwireTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.lag")}</p>
      <p>{p("sweet.used")}</p>
      <Linked text={p("sweet.link_line")} exhibit="powerline" />
      <Linked text={p("sweet.link_hob")} exhibit="inductionhob" />
      <Linked text={p("sweet.link_cellar")} exhibit="cellar" />
    </>
  );
}
