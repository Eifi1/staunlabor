/**
 * The text below the play of pencil or diamond: `DiamondModel`, `DiamondComputed`, `DiamondTrick`.
 *
 * Apart from `diamond-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `diamond-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { CutsView } from "./diamond-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.diamond.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.diamond.${key}`), symbol };
}

function ExhibitLink({ to }: { to: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>;
}

export function DiamondModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\rho_\mathrm{G} = \frac{m}{\tfrac{3\sqrt 3}{4}\,b^2\,h}`}
        reads={p("model.graphite")}
        symbols={[
          symbol(String.raw`\rho_\mathrm{G}`, "rhoG", "g/cm³"),
          symbol("m", "m", "g"),
          symbol("b", "b", "cm"),
          symbol("h", "h", "cm"),
        ]}
      />
      <Equation
        tex={String.raw`\rho_\mathrm{D} = \frac{8\,m}{a^3}, \quad b = \tfrac{\sqrt 3}{4}\,a`}
        reads={p("model.diamond")}
        symbols={[
          symbol(String.raw`\rho_\mathrm{D}`, "rhoD", "g/cm³"),
          symbol("m", "m", "g"),
          symbol("a", "a", "cm"),
          symbol("b", "b", "cm"),
        ]}
      />
      <p>{p("model.pressed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} n_\text{G} = \frac{1}{\sqrt 3\,b\,h} \\[6pt] n_\text{D} = \frac{4}{\sqrt 3\,a^2} \end{gathered}`}
        reads={p("model.crossing")}
        symbols={[
          symbol(String.raw`n_\text{G}`, "nG", "1/m²"),
          symbol(String.raw`n_\text{D}`, "nD", "1/m²"),
          symbol("b", "b", "m"),
          symbol("h", "h", "m"),
          symbol("a", "a", "m"),
        ]}
      />
      <Equation
        tex={String.raw`w = \frac{n\,E}{N_\mathrm{A}}`}
        reads={p("model.energy")}
        symbols={[
          symbol("w", "w", "J/m²"),
          symbol("n", "n", "1/m²"),
          symbol("E", "E", "J/mol"),
          symbol(String.raw`N_\mathrm{A}`, "NA", "1/mol"),
        ]}
      />
      <Equation
        tex={String.raw`p = 1.7\ \mathrm{GPa} + \frac{10.3\ \mathrm{GPa}}{5000\ \mathrm{K}}\;T`}
        reads={p("model.pressure")}
        symbols={[symbol("p", "p", "GPa"), symbol("T", "T", "K")]}
      />
      <p>{p("model.stays")}</p>
      <p>
        {p("model.more")} <ExhibitLink to="isomers" />, <ExhibitLink to="packing" />, <ExhibitLink to="graphite" />
      </p>
    </>
  );
}

export function DiamondComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.built")}</p>
      <Equation
        tex={String.raw`\begin{gathered} E_\mathrm{G} = \frac{H - w_0\,A\,N_\mathrm{A}}{3/2} \\[6pt] E_\mathrm{D} = \frac{H - 1.9\ \mathrm{kJ/mol}}{2} \end{gathered}`}
        reads={p("computed.worth")}
        symbols={[
          symbol(String.raw`E_\mathrm{G}`, "EG", "kJ/mol"),
          symbol(String.raw`E_\mathrm{D}`, "ED", "kJ/mol"),
          symbol("H", "H", "kJ/mol"),
          symbol("w_0", "w0", "J/m²"),
          symbol("A", "A", "m²"),
          symbol(String.raw`N_\mathrm{A}`, "NA", "1/mol"),
        ]}
      />
      <p>{p("computed.rough")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function DiamondTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <CutsView />
        <figcaption className="text-center text-caption text-muted">{p("bars.caption")}</figcaption>
      </figure>
      <p>{p("sweet.stronger")}</p>
      <p>{p("sweet.real")}</p>
    </>
  );
}
