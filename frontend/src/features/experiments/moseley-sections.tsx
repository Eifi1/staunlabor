/**
 * The text below the play of the numbers of the elements: `MoseleyModel`, `MoseleyComputed`, `MoseleyTrick`.
 *
 * Apart from `moseley-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `moseley-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { StridesView } from "./moseley-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.moseley.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.moseley.${key}`), symbol };
}

function ExhibitLink({ to }: { to: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>;
}

export function MoseleyModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\nu = \frac{c}{\lambda}`}
        reads={p("model.wave")}
        symbols={[
          symbol(String.raw`\nu`, "nu", "Hz"),
          symbol("c", "c", "m/s"),
          symbol(String.raw`\lambda`, "lambda", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} Q_\mathrm{K} = \sqrt{\frac{\nu}{\tfrac{3}{4}\,\nu_0}} \\[6pt] Q_\mathrm{L} = \sqrt{\frac{\nu}{\tfrac{5}{36}\,\nu_0}} \end{gathered}`}
        reads={p("model.steps")}
        symbols={[
          symbol(String.raw`Q_\mathrm{K}`, "QK"),
          symbol(String.raw`Q_\mathrm{L}`, "QL"),
          symbol(String.raw`\nu`, "nu", "Hz"),
          symbol(String.raw`\nu_0`, "nu0", "Hz"),
        ]}
      />
      <p>{p("model.readings")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \nu = A\,(N - b)^2 \\[4pt] \mathrm{K}\!:\ A = \tfrac{3}{4}\,\nu_0,\ b = 1 \\ \mathrm{L}\!:\ A = \tfrac{5}{36}\,\nu_0,\ b = 7.4 \end{gathered}`}
        reads={p("model.law")}
        symbols={[
          symbol(String.raw`\nu`, "nu", "Hz"),
          symbol("A", "A", "Hz"),
          symbol("N", "N"),
          symbol("b", "b"),
          symbol(String.raw`\nu_0`, "nu0", "Hz"),
        ]}
      />
      <p>{p("model.why")}</p>
      <p>{p("model.thulium")}</p>
      <p>{p("model.found")}</p>
      <p>
        {p("model.more")} <ExhibitLink to="xraytube" />, <ExhibitLink to="bragg" />, <ExhibitLink to="periodic" />
      </p>
    </>
  );
}

export function MoseleyComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.source")}</p>
      <Equation
        tex={String.raw`Q = Q_1 + (Q_2 - Q_1)\,\frac{k}{n}`}
        reads={p("computed.between")}
        symbols={[symbol("Q", "Q"), symbol("Q_1", "Q1"), symbol("Q_2", "Q2"), symbol("k", "k"), symbol("n", "n")]}
      />
      <Equation
        tex={String.raw`\lambda = \frac{1}{\tfrac{5}{36}\,R\,Q^2}`}
        reads={p("computed.back")}
        symbols={[symbol(String.raw`\lambda`, "lambda", "m"), symbol("R", "R", "1/m"), symbol("Q", "Q")]}
      />
      <p>{p("computed.compared")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function MoseleyTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.weight")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <StridesView />
        <figcaption className="text-center text-caption text-muted">{p("strides.caption")}</figcaption>
      </figure>
      <p>{p("sweet.nature")}</p>
    </>
  );
}
