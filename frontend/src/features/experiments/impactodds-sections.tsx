/**
 * The text below the play on impacts: `ImpactoddsModel`, `ImpactoddsComputed`, `ImpactoddsTrick`.
 *
 * Apart from `impactodds-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `impactodds-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LawChart } from "./impactodds-views";

/** The page's words, and the symbols that several equations share. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.impactodds.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.impactodds.${key}`),
    symbol,
    wait: symbol("T", "T", "a"),
    megatons: symbol(String.raw`E_\text{Mt}`, "EMt", "Mt"),
  };
}

export function ImpactoddsModel() {
  const { p, symbol, wait, megatons } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`E = \frac{\pi}{12}\,\rho\,D^3 v^2`}
        reads={p("model.energy")}
        symbols={[
          symbol("E", "E", "J"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("D", "D", "m"),
          symbol("v", "v", "m/s"),
        ]}
      />
      <Equation
        tex={String.raw`T = \frac{1}{3.7\,E_\text{kt}^{-0.9}}`}
        reads={p("model.flashes")}
        symbols={[wait, symbol(String.raw`E_\text{kt}`, "Ekt", "kt")]}
      />
      <Equation tex={String.raw`T = 109\,E_\text{Mt}^{0.78}`} reads={p("model.counts")} symbols={[wait, megatons]} />
      <Equation
        tex={String.raw`P = 1 - e^{-t/T}`}
        reads={p("model.chance")}
        symbols={[symbol("P", "P"), symbol("t", "t", "a"), wait]}
      />
      <p>{p("model.not_due")}</p>
    </>
  );
}

export function ImpactoddsComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.joined")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LawChart />
        <figcaption className="text-center text-caption text-muted">{p("computed.laws_caption")}</figcaption>
      </figure>
      <p>{p("computed.table")}</p>
      <Equation
        tex={String.raw`\begin{gathered} t_{n+1} = t_n - T_n \ln u \\ T_{n+1} = \frac{T_n}{w} \end{gathered}`}
        reads={p("computed.records")}
        symbols={[symbol("t_n", "tn", "a"), symbol("T_n", "Tn", "a"), symbol("u,\\,w", "uw")]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ImpactoddsTrick() {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "crater" | "meteor" | "asteroid" | "hundredflood") => (
    <p>
      {p(`sweet.${exhibit}`)}{" "}
      <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.steep")}</p>
      <p>{p("sweet.place")}</p>
      {link("crater")}
      {link("meteor")}
      {link("asteroid")}
      {link("hundredflood")}
    </>
  );
}
