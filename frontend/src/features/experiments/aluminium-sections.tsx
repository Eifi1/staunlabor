/**
 * The text below the play of the metal that current sets free: `AluminiumModel`, `AluminiumComputed`, `AluminiumTrick`.
 *
 * Apart from `aluminium-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `aluminium-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { CansView } from "./aluminium-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.aluminium.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.aluminium.${key}`), symbol };
}

function ExhibitLink({ to }: { to: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>;
}

export function AluminiumModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{Al^{3+}} + 3\,\mathrm{e^-} \rightarrow \mathrm{Al} \\ 2\,\mathrm{Al_2O_3} + 3\,\mathrm{C} \\ \rightarrow 4\,\mathrm{Al} + 3\,\mathrm{CO_2} \end{gathered}`}
        reads={p("model.reaction")}
        symbols={[
          symbol(String.raw`\mathrm{Al^{3+}}`, "ion"),
          symbol(String.raw`\mathrm{e^-}`, "e"),
          symbol(String.raw`\mathrm{Al}`, "Al"),
          symbol(String.raw`\mathrm{Al_2O_3}`, "alumina"),
          symbol(String.raw`\mathrm{C}`, "C"),
          symbol(String.raw`\mathrm{CO_2}`, "CO2"),
        ]}
      />
      <Equation
        tex={String.raw`m = \eta\,\frac{I\,t}{3\,F}\,M`}
        reads={p("model.faraday")}
        symbols={[
          symbol("m", "m", "g"),
          symbol(String.raw`\eta`, "eta"),
          symbol("I", "I", "A"),
          symbol("t", "t", "s"),
          symbol("F", "F", "C/mol"),
          symbol("M", "M", "g/mol"),
        ]}
      />
      <p>{p("model.ampere")}</p>
      <Equation
        tex={String.raw`\begin{gathered} U = U_\mathrm{r} + U_\mathrm{b}\,\frac{d}{d_0} + U_\mathrm{x} \\[4pt] U_\mathrm{r} = 1.20\ \mathrm{V}, \quad U_\mathrm{b} = 1.75\ \mathrm{V} \\ d_0 = 4.5\ \mathrm{cm}, \quad U_\mathrm{x} = 1.65\ \mathrm{V} \end{gathered}`}
        reads={p("model.voltage")}
        symbols={[
          symbol("U", "U", "V"),
          symbol(String.raw`U_\mathrm{r}`, "Ur", "V"),
          symbol(String.raw`U_\mathrm{b}`, "Ub", "V"),
          symbol("d", "d", "cm"),
          symbol("d_0", "d0", "cm"),
          symbol(String.raw`U_\mathrm{x}`, "Ux", "V"),
        ]}
      />
      <p>{p("model.near")}</p>
      <Equation
        tex={String.raw`w = \frac{3\,F\,U}{\eta\,M}`}
        reads={p("model.work")}
        symbols={[
          symbol("w", "w", "J/g"),
          symbol("F", "F", "C/mol"),
          symbol("U", "U", "V"),
          symbol(String.raw`\eta`, "eta"),
          symbol("M", "M", "g/mol"),
        ]}
      />
      <p>{p("model.gas")}</p>
      <p>{p("model.history")}</p>
      <p>
        {p("model.water")} <ExhibitLink to="electrolysis" />
      </p>
    </>
  );
}

export function AluminiumComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.source")}</p>
      <Equation
        tex={String.raw`\begin{gathered} P_\mathrm{q} = U\,I - w_0\,\frac{m}{t} \\[4pt] w_0 = 5.99\ \mathrm{kWh/kg} \end{gathered}`}
        reads={p("computed.heat")}
        symbols={[
          symbol(String.raw`P_\mathrm{q}`, "Pq", "W"),
          symbol("U", "U", "V"),
          symbol("I", "I", "A"),
          symbol("w_0", "w0", "kWh/kg"),
          symbol("m", "m", "kg"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("computed.least")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function AluminiumTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CansView />
        <figcaption className="text-center text-caption text-muted">{p("cans.caption")}</figcaption>
      </figure>
      <p>{p("sweet.chain")}</p>
    </>
  );
}
