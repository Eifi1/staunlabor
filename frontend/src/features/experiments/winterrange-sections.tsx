/**
 * The text below the winter car's play: `WinterrangeModel`, `WinterrangeComputed`, `WinterrangeTrick`.
 *
 * Apart from `winterrange-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `winterrange-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

const INSIDE = String.raw`T_\text{i}`;
const HOLD = String.raw`P_\text{h}`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.winterrange.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.winterrange.${key}`), symbol };
}

export function WinterrangeModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`F_\text{R} = \frac{c_\text{R}\,m\,g}{1 + K\,(T - T_0)}`}
        reads={p("model.tyres")}
        symbols={[
          symbol(String.raw`F_\text{R}`, "FR", "N"),
          symbol(String.raw`c_\text{R}`, "cR"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("K", "K", "1/K"),
          symbol("T", "T", "°C"),
          symbol("T_0", "T0", "°C"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} F_\text{L} = \tfrac{1}{2}\,\rho\,c_\text{w}A\,v^2 \\ \rho = \frac{p}{R_\text{s}\,(T + 273.15)} \end{gathered}`}
        reads={p("model.air")}
        symbols={[
          symbol(String.raw`F_\text{L}`, "FL", "N"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol(String.raw`c_\text{w}A`, "cwA", "m²"),
          symbol("v", "v", "m/s"),
          symbol("p", "p", "Pa"),
          symbol(String.raw`R_\text{s}`, "Rs", "J/(kg·K)"),
          symbol("T", "T", "°C"),
        ]}
      />
      <Equation
        tex={String.raw`C\,\frac{\mathrm{d}${INSIDE}}{\mathrm{d}t} = P - k\,(${INSIDE} - T)`}
        reads={p("model.cabin")}
        symbols={[
          symbol("C", "C", "J/K"),
          symbol(INSIDE, "Ti", "°C"),
          symbol("t", "t", "s"),
          symbol("P", "P", "W"),
          symbol("k", "k", "W/K"),
          symbol("T", "T", "°C"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <p>{p("model.pump")}</p>
      <p>{p("model.measured")}</p>
    </>
  );
}

export function WinterrangeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} t_\text{w} = \frac{C}{k}\,\ln\frac{P}{P - ${HOLD}} \\ ${HOLD} = k\,(T_\text{z} - T) \end{gathered}`}
        reads={p("computed.warm")}
        symbols={[
          symbol(String.raw`t_\text{w}`, "tw", "s"),
          symbol("C", "C", "J/K"),
          symbol("k", "k", "W/K"),
          symbol("P", "P", "W"),
          symbol(HOLD, "Ph", "W"),
          symbol(String.raw`T_\text{z}`, "Tz", "°C"),
          symbol("T", "T", "°C"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \frac{E}{L} &= \frac{F_\text{R} + F_\text{L}}{\eta} \\ &+ \frac{P_\text{n} + ${HOLD}/\varepsilon}{v} \\ &+ \frac{(P - ${HOLD})\,\min(t_\text{w},\, L/v)}{\varepsilon\,L} \end{aligned}`}
        reads={p("computed.trip")}
        symbols={[
          symbol("E", "E", "J"),
          symbol("L", "L", "m"),
          symbol(String.raw`F_\text{R}`, "FR", "N"),
          symbol(String.raw`F_\text{L}`, "FL", "N"),
          symbol(String.raw`\eta`, "eta"),
          symbol(String.raw`P_\text{n}`, "Pn", "W"),
          symbol(HOLD, "Ph", "W"),
          symbol("P", "P", "W"),
          symbol(String.raw`\varepsilon`, "eps"),
          symbol("v", "v", "m/s"),
          symbol(String.raw`t_\text{w}`, "tw", "s"),
        ]}
      />
      <p>{p("computed.range")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The three kinds of what the cold costs, and what helps against each in this model. */
export function WinterrangeTrick() {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "cruising" | "recuperation" | "batterycar" | "heatpump") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.km")}</p>
      <p>{p("sweet.hour")}</p>
      <p>{p("sweet.trip")}</p>
      <p>{p("sweet.levers")}</p>
      <p>
        {p("sweet.links")} {link("cruising")}, {link("recuperation")}, {link("batterycar")}, {link("heatpump")}
      </p>
    </>
  );
}
