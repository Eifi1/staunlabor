/**
 * The text below the play of the breath of silver: `ElectroplatingModel`, `ElectroplatingComputed`, `ElectroplatingTrick`.
 *
 * Apart from `electroplating-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `electroplating-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { EdgeView } from "./electroplating-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.electroplating.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.electroplating.${key}`), symbol };
}

function ExhibitLink({ to }: { to: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>;
}

export function ElectroplatingModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{Ag^+} + \mathrm{e^-} \rightarrow \mathrm{Ag} \\ \mathrm{Ag} \rightarrow \mathrm{Ag^+} + \mathrm{e^-} \end{gathered}`}
        reads={p("model.reaction")}
        symbols={[
          symbol(String.raw`\mathrm{Ag^+}`, "ion"),
          symbol(String.raw`\mathrm{e^-}`, "e"),
          symbol(String.raw`\mathrm{Ag}`, "Ag"),
        ]}
      />
      <Equation
        tex={String.raw`m = \frac{I\,t}{z\,F}\,M`}
        reads={p("model.faraday")}
        symbols={[
          symbol("m", "m", "g"),
          symbol("I", "I", "A"),
          symbol("t", "t", "s"),
          symbol("z", "z"),
          symbol("F", "F", "C/mol"),
          symbol("M", "M", "g/mol"),
        ]}
      />
      <p>{p("model.minute")}</p>
      <Equation
        tex={String.raw`d = \frac{m}{\rho\,A}`}
        reads={p("model.layer")}
        symbols={[
          symbol("d", "d", "cm"),
          symbol("m", "m", "g"),
          symbol(String.raw`\rho`, "rho", "g/cm³"),
          symbol("A", "A", "cm²"),
        ]}
      />
      <p>{p("model.gold")}</p>
      <Equation
        tex={String.raw`\frac{d(r)}{\bar d} = \frac{1}{2\,\sqrt{1 - (r/R)^2}}`}
        reads={p("model.disc")}
        symbols={[
          symbol("d(r)", "dr", "µm"),
          symbol(String.raw`\bar d`, "dmean", "µm"),
          symbol("r", "r", "cm"),
          symbol("R", "R", "cm"),
        ]}
      />
      <p>{p("model.even")}</p>
      <p>{p("model.history")}</p>
      <p>
        {p("model.more")} <ExhibitLink to="electrolysis" />, <ExhibitLink to="aluminium" />, <ExhibitLink to="silver" />
      </p>
    </>
  );
}

export function ElectroplatingComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.source")}</p>
      <Equation
        tex={String.raw`n = d\,\sqrt[3]{\frac{\rho\,N_\mathrm{A}}{M}}`}
        reads={p("computed.deep")}
        symbols={[
          symbol("n", "n"),
          symbol("d", "d", "cm"),
          symbol(String.raw`\rho`, "rho", "g/cm³"),
          symbol(String.raw`N_\mathrm{A}`, "NA", "1/mol"),
          symbol("M", "M", "g/mol"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{\bar d_{ab}}{\bar d} = \frac{\sqrt{1-a^2} - \sqrt{1-b^2}}{b^2 - a^2}`}
        reads={p("computed.ring")}
        symbols={[
          symbol(String.raw`\bar d_{ab}`, "dab", "µm"),
          symbol(String.raw`\bar d`, "dmean", "µm"),
          symbol("a", "a"),
          symbol("b", "b"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ElectroplatingTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.count")}</p>
      <p>{p("sweet.ampere")}</p>
      <p>{p("sweet.edges")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <EdgeView />
        <figcaption className="text-center text-caption text-muted">{p("edge.caption")}</figcaption>
      </figure>
    </>
  );
}
