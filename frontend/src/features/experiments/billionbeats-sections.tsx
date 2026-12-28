/**
 * The text below the heartbeats' play: `BillionbeatsModel`, `BillionbeatsComputed`, `BillionbeatsTrick`.
 *
 * Apart from `billionbeats-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `billionbeats-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { LawsChart } from "./billionbeats-views";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.billionbeats.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.billionbeats.${key}`),
    symbol,
    beats: symbol("N", "N"),
    pulse: symbol("f", "f", "1/min"),
    life: symbol("L", "L", "a"),
    mass: symbol("M", "M", "kg"),
  };
}

export function BillionbeatsModel() {
  const { p, beats, pulse, life, mass } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation tex={String.raw`N = 525\,960\,f\,L`} reads={p("model.count")} symbols={[beats, pulse, life]} />
      <p>{p("model.laws_intro")}</p>
      <Equation
        tex={String.raw`f = 241\left(\frac{M}{1\ \text{kg}}\right)^{-0.25}`}
        reads={p("model.pulse")}
        symbols={[pulse, mass]}
      />
      <Equation
        tex={String.raw`L = 9.92\left(\frac{M}{1\ \text{kg}}\right)^{0.209}`}
        reads={p("model.life")}
        symbols={[life, mass]}
      />
      <Equation
        tex={String.raw`N = 1.26 \cdot 10^9\left(\frac{M}{1\ \text{kg}}\right)^{-0.041}`}
        reads={p("model.product")}
        symbols={[beats, mass]}
      />
      <p>{p("model.scatter")}</p>
    </>
  );
}

export function BillionbeatsComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.added")}</p>
      <Equation
        tex={String.raw`\bar N = \left(N_1 N_2 \cdots N_{36}\right)^{1/36}`}
        reads={p("computed.mean")}
        symbols={[symbol(String.raw`\bar N`, "mean"), symbol("N_1", "N1")]}
      />
      <p>{p("computed.levine")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function BillionbeatsTrick() {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.cancel")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LawsChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.laws_caption")}</figcaption>
      </figure>
      <p>{p("sweet.others")}</p>
      <p>{p("sweet.no_stock")}</p>
      <p>
        {p("sweet.shrew")}{" "}
        <TextLink href={exhibitEntry("shrew").path}>{t("experiments.exhibits.shrew.title")}</TextLink>
      </p>
      <p>
        {p("sweet.scaling")}{" "}
        <TextLink href={exhibitEntry("scaling").path}>{t("experiments.exhibits.scaling.title")}</TextLink>
      </p>
    </>
  );
}
