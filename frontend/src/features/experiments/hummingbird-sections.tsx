/**
 * The text below the hummingbird's play: `HummingbirdModel`, `HummingbirdComputed`, `HummingbirdTrick`.
 *
 * Apart from `hummingbird-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `hummingbird-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.hummingbird.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.hummingbird.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function HummingbirdModel() {
  const { p, symbol } = useWords();
  const mass = symbol("m", "m", "kg");
  const gravity = symbol("g", "g", "m/s²");
  const air = symbol(String.raw`\rho`, "rho", "kg/m³");
  const power = symbol("P", "P", "W");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} v &= \sqrt{\frac{m\,g}{2\,\rho\,\Phi R^2}} \\ P &= k\,m\,g\,v \end{aligned}`}
        reads={p("model.air")}
        symbols={[
          symbol("v", "v", "m/s"),
          mass,
          gravity,
          air,
          symbol(String.raw`\Phi`, "Phi", "rad"),
          symbol("R", "R", "m"),
          power,
          symbol("k", "k"),
        ]}
      />
      <Equation
        tex={String.raw`f = \frac{m^{3/8}\,g^{1/2}}{b^{23/24}\,S^{1/3}\,\rho^{3/8}}`}
        reads={p("model.beats")}
        symbols={[symbol("f", "f", "1/s"), mass, gravity, symbol("b", "b", "m"), symbol("S", "S", "m²"), air]}
      />
      <p>{p("model.beats_numbers")}</p>
      <Equation
        tex={String.raw`W = \frac{P}{\mu\,m\,f}`}
        reads={p("model.work")}
        symbols={[symbol("W", "W", "J/kg"), power, symbol(String.raw`\mu`, "mu"), mass, symbol("f", "f", "1/s")]}
      />
      <p>{p("model.work_numbers")}</p>
      <Linked text={p("model.link_vformation")} exhibit="vformation" />
    </>
  );
}

export function HummingbirdComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ln E &= 2.04 + 0.96\,\ln M \\ N &= \frac{E}{s\,H} \end{aligned}`}
        reads={p("computed.day")}
        symbols={[
          symbol("E", "E", "kJ"),
          symbol("M", "M", "g"),
          symbol("N", "N", "g"),
          symbol("s", "s"),
          symbol("H", "H", "kJ/g"),
        ]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HummingbirdTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.longer")}</p>
      <p>{p("sweet.near")}</p>
      <p>{p("sweet.nectar")}</p>
      <Linked text={p("sweet.link_shrew")} exhibit="shrew" />
      <Linked text={p("sweet.link_scaling")} exhibit="scaling" />
      <Linked text={p("sweet.link_helicopter")} exhibit="helicopter" />
    </>
  );
}
