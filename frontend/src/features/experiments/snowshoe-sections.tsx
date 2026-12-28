/**
 * The text below the snow's play: `SnowshoeModel`, `SnowshoeComputed`, `SnowshoeTrick`.
 *
 * Apart from `snowshoe-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `snowshoe-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LadderChart, MeasuredChart } from "./snowshoe-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.snowshoe.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.snowshoe.${key}`),
    symbol,
    strength: symbol(String.raw`\sigma`, "sigma", "g/cm²"),
    density: symbol(String.raw`\rho`, "rho", "kg/m³"),
    water: symbol(String.raw`\rho_\text{W}`, "rhoW", "kg/m³"),
    carrying: symbol(String.raw`\rho_1`, "rho1", "kg/m³"),
    load: symbol("p", "p", "g/cm²"),
  };
}

export function SnowshoeModel() {
  const { p, symbol, strength, density, water, carrying, load } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`p = \frac{m}{k\,A}`}
        reads={p("model.load")}
        symbols={[load, symbol("m", "m", "g"), symbol("k", "k"), symbol("A", "A", "cm²")]}
      />
      <p>{p("model.strength_intro")}</p>
      <Equation
        tex={String.raw`\sigma = 35\,500\left(\frac{\rho}{\rho_\text{W}}\right)^{3.92}`}
        reads={p("model.settled")}
        symbols={[strength, density, water]}
      />
      <Equation
        tex={String.raw`\sigma = 6.67\;e^{10.24\,\rho/\rho_\text{W}}`}
        reads={p("model.fresh")}
        symbols={[strength, density, water]}
      />
      <p>{p("model.sink_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \sigma(\rho_1) = p \\ s = h\left(1 - \frac{\rho}{\rho_1}\right) \end{gathered}`}
        reads={p("model.sink")}
        symbols={[strength, carrying, load, symbol("s", "s", "cm"), symbol("h", "h", "cm"), density]}
      />
      <p>{p("model.numbers")}</p>
    </>
  );
}

export function SnowshoeComputed() {
  const { p, symbol, strength, density, water, carrying, load } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\rho_1 = \rho_\text{W}\left(\frac{p}{35\,500}\right)^{1/3.92}`}
        reads={p("computed.inverse")}
        symbols={[carrying, water, load]}
      />
      <Equation
        tex={String.raw`\sigma = \sigma_{150}\left(\frac{\rho}{150\ \text{kg/m}^3}\right)^{2.55}`}
        reads={p("computed.between")}
        symbols={[strength, symbol(String.raw`\sigma_{150}`, "sigma150", "g/cm²"), density]}
      />
      <p>{p("computed.measured")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MeasuredChart />
        <figcaption className="text-center text-caption text-muted">{p("measured.caption")}</figcaption>
      </figure>
      <p>{p("computed.sources")}</p>
      <p>{p("computed.scatter")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SnowshoeTrick() {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.pressed")}</p>
      <p>{p("sweet.ladder")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LadderChart />
        <figcaption className="text-center text-caption text-muted">{p("ladder.caption")}</figcaption>
      </figure>
      <p>
        {p("sweet.tyre")}{" "}
        <TextLink href={exhibitEntry("tyrepressure").path}>{t("experiments.exhibits.tyrepressure.title")}</TextLink>
      </p>
    </>
  );
}
