/**
 * The text below the play of the gas thermometer: `GasthermometerModel`, `GasthermometerComputed`, `GasthermometerTrick`.
 *
 * Apart from `gasthermometer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `gasthermometer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { ThinChart } from "./gasthermometer-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.gasthermometer.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.gasthermometer.${key}`), symbol };
}

export function GasthermometerModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.line_intro")}</p>
      <Equation
        tex={String.raw`p = p_0\,(1 + \beta\,t)`}
        reads={p("model.line")}
        symbols={[
          symbol("p", "p", "bar"),
          symbol("p_0", "p0", "bar"),
          symbol(String.raw`\beta`, "beta", "1/°C"),
          symbol("t", "t", "°C"),
        ]}
      />
      <p>{p("model.line_numbers")}</p>
      <Equation
        tex={String.raw`t_0 = -\frac{1}{\beta}`}
        reads={p("model.zero")}
        symbols={[symbol("t_0", "t0", "°C"), symbol(String.raw`\beta`, "beta", "1/°C")]}
      />
      <p>{p("model.zero_numbers")}</p>
      <p>{p("model.push_intro")}</p>
      <Equation
        tex={String.raw`p = \frac{N\,m\,v^2}{3\,V}`}
        reads={p("model.push")}
        symbols={[
          symbol("p", "p", "Pa"),
          symbol("N", "N"),
          symbol("m", "m", "kg"),
          symbol("v", "v", "m/s"),
          symbol("V", "V", "m³"),
        ]}
      />
      <Equation
        tex={String.raw`v = \sqrt{\frac{3\,R\,T}{M}}`}
        reads={p("model.speed")}
        symbols={[
          symbol("v", "v", "m/s"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("T", "T", "K"),
          symbol("M", "M", "kg/mol"),
        ]}
      />
      <p>{p("model.speed_numbers")}</p>
      <p>{p("model.spread_intro")}</p>
      <Equation
        tex={String.raw`s_0 = \frac{s}{p_0\,\beta}\sqrt{\frac{1}{6} + \frac{(t_0 - \bar t)^2}{\sum (t_i - \bar t)^2}}`}
        reads={p("model.spread")}
        symbols={[
          symbol("s_0", "s0", "°C"),
          symbol("s", "s", "bar"),
          symbol("p_0", "p0", "bar"),
          symbol(String.raw`\beta`, "beta", "1/°C"),
          symbol("t_0", "t0", "°C"),
          symbol(String.raw`t_i,\ \bar t`, "ti", "°C"),
        ]}
      />
      <p>{p("model.spread_numbers")}</p>
    </>
  );
}

export function GasthermometerComputed() {
  const { p } = useWords();
  return (
    <>
      <p>{p("computed.source")}</p>
      <p>{p("computed.rule")}</p>
      <p>{p("computed.luck")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function GasthermometerTrick() {
  const { t, p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.amontons")}</p>
      <p>{p("sweet.thin")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ThinChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.thin_caption")}</figcaption>
      </figure>
      <p>{p("sweet.home")}</p>
      <p>{p("sweet.still")}</p>
      <p>
        {p("sweet.condensate")}{" "}
        <TextLink href={exhibitEntry("condensate").path}>{t("experiments.exhibits.condensate.title")}</TextLink>
      </p>
      <p>
        {p("sweet.lasercooling")}{" "}
        <TextLink href={exhibitEntry("lasercooling").path}>{t("experiments.exhibits.lasercooling.title")}</TextLink>
      </p>
    </>
  );
}
