/**
 * The text below the play of the silver spoon: `SilverModel`, `SilverComputed`, `SilverTrick`.
 *
 * Apart from `silver-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `silver-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BalanceView } from "./silver-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.silver.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.silver.${key}`), symbol };
}

function ExhibitLink({ to }: { to: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>;
}

export function SilverModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{Ag_2S} + 2\,\mathrm{e^-} \rightarrow 2\,\mathrm{Ag} + \mathrm{S^{2-}} \\ \mathrm{Al} + 3\,\mathrm{OH^-} \\ \rightarrow \mathrm{Al(OH)_3} + 3\,\mathrm{e^-} \end{gathered}`}
        reads={p("model.reaction")}
        symbols={[
          symbol(String.raw`\mathrm{Ag_2S}`, "Ag2S"),
          symbol(String.raw`\mathrm{e^-}`, "e"),
          symbol(String.raw`\mathrm{Ag}`, "Ag"),
          symbol(String.raw`\mathrm{S^{2-}}`, "S2"),
          symbol(String.raw`\mathrm{Al}`, "Al"),
          symbol(String.raw`\mathrm{OH^-}`, "OH"),
          symbol(String.raw`\mathrm{Al(OH)_3}`, "AlOH"),
        ]}
      />
      <p>{p("model.cell")}</p>
      <Equation
        tex={String.raw`\begin{gathered} U = E_\mathrm{S} - E_\mathrm{Al} \\ E_\mathrm{S} = -0.69\ \mathrm{V} \\ E_\mathrm{Al} = -2.31\ \mathrm{V} \end{gathered}`}
        reads={p("model.volts")}
        symbols={[
          symbol("U", "U", "V"),
          symbol(String.raw`E_\mathrm{S}`, "ES", "V"),
          symbol(String.raw`E_\mathrm{Al}`, "EA", "V"),
        ]}
      />
      <Equation
        tex={String.raw`n = \frac{\rho\,d\,A}{M}, \quad Q = 2\,F\,n`}
        reads={p("model.charge")}
        symbols={[
          symbol("n", "n", "mol"),
          symbol(String.raw`\rho`, "rho", "g/cm³"),
          symbol("d", "d", "cm"),
          symbol("A", "A", "cm²"),
          symbol("M", "M", "g/mol"),
          symbol("Q", "Q", "C"),
          symbol("F", "F", "C/mol"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} m_\mathrm{Ag} = 2\,n\,M_\mathrm{Ag} \\[4pt] m_\mathrm{Al} = \frac{2}{3}\,n\,M_\mathrm{Al} \end{gathered}`}
        reads={p("model.mass")}
        symbols={[
          symbol(String.raw`m_\mathrm{Ag}`, "mAg", "g"),
          symbol(String.raw`m_\mathrm{Al}`, "mAl", "g"),
          symbol("n", "n", "mol"),
          symbol(String.raw`M_\mathrm{Ag}`, "MAg", "g/mol"),
          symbol(String.raw`M_\mathrm{Al}`, "MAl", "g/mol"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.hydrogen")}</p>
      <p>
        {p("model.link")} <ExhibitLink to="voltaic" />
      </p>
    </>
  );
}

export function SilverComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.source")}</p>
      <Equation
        tex={String.raw`I = \frac{Q}{t}`}
        reads={p("computed.current")}
        symbols={[symbol("I", "I", "A"), symbol("Q", "Q", "C"), symbol("t", "t", "s")]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SilverTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <Equation
        tex={String.raw`p = 1 - \frac{2\,M_\mathrm{Ag}}{M}\,\frac{\rho}{\rho_\mathrm{Ag}}`}
        reads={p("sweet.pores")}
        symbols={[
          symbol("p", "p"),
          symbol(String.raw`M_\mathrm{Ag}`, "MAg", "g/mol"),
          symbol("M", "M", "g/mol"),
          symbol(String.raw`\rho`, "rho", "g/cm³"),
          symbol(String.raw`\rho_\mathrm{Ag}`, "rhoAg", "g/cm³"),
        ]}
      />
      <p>{p("sweet.seen")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <BalanceView />
        <figcaption className="text-center text-caption text-muted">{p("balance.caption")}</figcaption>
      </figure>
      <p>{p("sweet.cloth")}</p>
    </>
  );
}
