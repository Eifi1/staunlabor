/**
 * The text below the play of two things at once: `TwotasksModel`, `TwotasksComputed`, `TwotasksTrick`.
 *
 * Apart from `twotasks-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `twotasks-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { MeasuredView } from "./twotasks-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.twotasks.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.twotasks.${key}`), symbol };
}

function ExhibitLink({ to }: { to: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>;
}

export function TwotasksModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`T = S + E + D`}
        reads={p("model.alone")}
        symbols={[symbol("T", "T", "ms"), symbol("S", "S", "ms"), symbol("E", "E", "ms"), symbol("D", "D", "ms")]}
      />
      <Equation
        tex={String.raw`b = \max\,(S + E + U,\; V + S)`}
        reads={p("model.begins")}
        symbols={[symbol("b", "b", "ms"), symbol("U", "U", "ms"), symbol("V", "V", "ms")]}
      />
      <Equation tex={String.raw`T_2 = b + E + D - V`} reads={p("model.second")} symbols={[symbol("T_2", "T2", "ms")]} />
      <Equation
        tex={String.raw`W = \max\,(E + U - V,\; 0)`}
        reads={p("model.wait")}
        symbols={[symbol("W", "W", "ms")]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.assumed")}</p>
      <p>{p("model.other")}</p>
    </>
  );
}

export function TwotasksComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} K_U &= m_{\text{n}} - m_{\text{g}} \\ K_M &= m_{\text{g}} - m_{\text{a}} \end{aligned}`}
        reads={p("computed.costs")}
        symbols={[
          symbol("K_U", "KU", "ms"),
          symbol("K_M", "KM", "ms"),
          symbol(String.raw`m_{\text{n}}`, "mn", "ms"),
          symbol(String.raw`m_{\text{g}}`, "mg", "ms"),
          symbol(String.raw`m_{\text{a}}`, "ma", "ms"),
        ]}
      />
      <p>{p("computed.rounds")}</p>
      <p>{p("computed.sure")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function TwotasksTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MeasuredView />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.together")}</p>
      <p>
        {p("sweet.more")} <ExhibitLink to="choice" />, <ExhibitLink to="stroop" />
      </p>
    </>
  );
}
