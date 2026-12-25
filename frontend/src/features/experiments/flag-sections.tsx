/**
 * The text below the play of the flag in the wind: `FlagModel`, `FlagComputed`, `FlagTrick`.
 *
 * Apart from `flag-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `flag-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { PushChart } from "./flag-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.flag.symbols.${key}`),
    unit,
  });
  const shared = {
    rho: symbol(String.raw`\rho`, "rho", "kg/m³"),
    k: symbol("k", "k", "1/m"),
    U: symbol("U", "U", "m/s"),
    m: symbol("m", "m", "kg/m²"),
    B: symbol("B", "B", "N·m"),
  };
  return { t, p: (key: string) => t(`experiments.flag.${key}`), symbol, shared };
}

export function FlagModel() {
  const { p, symbol, shared } = useWords();
  return (
    <>
      <p>{p("model.push_intro")}</p>
      <p>{p("model.run_intro")}</p>
      <Equation
        tex={String.raw`2\rho k\,(U - V)^2 + m\,k^2 V^2 = B\,k^4`}
        reads={p("model.balance")}
        symbols={[shared.rho, shared.k, shared.U, symbol("V", "V", "m/s"), shared.m, shared.B]}
      />
      <p>{p("model.threshold_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} U_c = k\,\sqrt{B\left(\frac{1}{m} + \frac{k}{2\rho}\right)}, \\[0.4em] k = \frac{2\pi}{L} \end{gathered}`}
        reads={p("model.threshold")}
        symbols={[symbol("U_c", "Uc", "m/s"), shared.k, shared.B, shared.m, shared.rho, symbol("L", "L", "m")]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.real")}</p>
    </>
  );
}

export function FlagComputed() {
  const { p, symbol, shared } = useWords();
  return (
    <>
      <p>{p("computed.equation_intro")}</p>
      <Equation
        tex={String.raw`m\,\omega^2 + \frac{2\rho}{k}\,(\omega - U k)^2 = B\,k^4`}
        reads={p("computed.equation")}
        symbols={[shared.m, symbol(String.raw`\omega`, "omega", "1/s"), shared.rho, shared.k, shared.U, shared.B]}
      />
      <p>{p("computed.length")}</p>
      <p>{p("computed.values")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function FlagTrick() {
  const { t, p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PushChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.push_caption")}</figcaption>
      </figure>
      <p>{p("sweet.chart")}</p>
      <p>{p("sweet.heavy")}</p>
      <p>{p("sweet.cloth")}</p>
      <p>{p("sweet.pole")}</p>
      <p>
        {p("sweet.bridge")}{" "}
        <TextLink href={exhibitEntry("flutter").path}>{t("experiments.exhibits.flutter.title")}</TextLink>
      </p>
      <p>
        {p("sweet.hose")} <TextLink href={exhibitEntry("hose").path}>{t("experiments.exhibits.hose.title")}</TextLink>
      </p>
    </>
  );
}
