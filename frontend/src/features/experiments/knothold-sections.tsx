/**
 * The text below the clove hitch's play: `KnotholdModel`, `KnotholdComputed`, `KnotholdTrick`.
 *
 * Apart from `knothold-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `knothold-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.knothold.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.knothold.${key}`),
    symbol,
    mu: symbol(String.raw`\mu`, "mu"),
    eps: symbol(String.raw`\varepsilon`, "eps"),
    eta: symbol(String.raw`\eta`, "eta"),
    T0: symbol("T_0", "T0", "N"),
    T1: symbol("T_1", "T1", "N"),
    T2: symbol("T_2", "T2", "N"),
  };
}

export function KnotholdModel() {
  const { p, mu, eps, eta, T0, T1, T2 } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`T_2 = \varepsilon\,T_1, \quad \varepsilon = e^{2\pi\mu}`}
        reads={p("model.turn")}
        symbols={[T1, T2, eps, mu]}
      />
      <p>
        {p("model.turns")}{" "}
        <TextLink href={exhibitEntry("capstan").path}>{t("experiments.exhibits.capstan.title")}</TextLink>
      </p>
      <p>{p("model.over")}</p>
      <Equation tex={String.raw`T_1 = T_0 + \eta\,T_2`} reads={p("model.pinch")} symbols={[T0, T1, T2, eta]} />
      <p>{p("model.loop")}</p>
      <Equation tex={String.raw`\eta\,\varepsilon \geq 1`} reads={p("model.hold")} symbols={[eta, eps]} />
      <p>{p("model.numbers")}</p>
      <p>{p("model.scale")}</p>
    </>
  );
}

export function KnotholdComputed() {
  const { p, symbol, mu, eps, eta, T0 } = useWords();
  return (
    <>
      <p>{p("computed.sources")}</p>
      <Equation
        tex={String.raw`\eta = 4\mu\,\frac{\sqrt{q + 2q^2}}{1 + 3q}`}
        reads={p("computed.kink")}
        symbols={[eta, mu, symbol("q", "q")]}
      />
      <Equation
        tex={String.raw`T_0 = T_4\,\frac{1 - \eta\,\varepsilon}{\varepsilon\,(\varepsilon + \eta)}`}
        reads={p("computed.needed")}
        symbols={[T0, symbol("T_4", "T4", "N"), eps, eta]}
      />
      <p>{p("computed.halving")}</p>
      <p>{p("computed.drawn")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function KnotholdTrick() {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.thick")}</p>
      <p>{p("sweet.smooth")}</p>
      <p>{p("sweet.extra")}</p>
      <p>{p("sweet.reality")}</p>
      <p>
        {p("sweet.to_knots")}{" "}
        <TextLink href={exhibitEntry("knots").path}>{t("experiments.exhibits.knots.title")}</TextLink>
      </p>
    </>
  );
}
