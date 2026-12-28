/**
 * The text below the play of Voyager's generators: `NuclearbatteryModel`, `NuclearbatteryComputed`, `NuclearbatteryTrick`.
 *
 * Apart from `nuclearbattery-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `nuclearbattery-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

const JUPITER = String.raw`r_\text{J}`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.nuclearbattery.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.nuclearbattery.${key}`), symbol };
}

export function NuclearbatteryModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`p = \frac{\ln 2}{T}\,\frac{N_\text{A}}{M}\,E`}
        reads={p("model.gram")}
        symbols={[
          symbol("p", "p", "W/g"),
          symbol("T", "Ts", "s"),
          symbol(String.raw`N_\text{A}`, "NA", "1/mol"),
          symbol("M", "M", "g/mol"),
          symbol("E", "E", "J"),
        ]}
      />
      <Equation
        tex={String.raw`Q = Q_0\,2^{-t/T}`}
        reads={p("model.decay")}
        symbols={[symbol("Q", "Q", "W"), symbol("Q_0", "Q0", "W"), symbol("t", "t", "a"), symbol("T", "T", "a")]}
      />
      <p>{p("model.couples")}</p>
      <Equation
        tex={String.raw`S = \frac{S_1}{r^2}`}
        reads={p("model.sunlight")}
        symbols={[symbol("S", "S", "W/m²"), symbol("S_1", "S1", "W/m²"), symbol("r", "r", "au")]}
      />
      <p>{p("model.limits")}</p>
    </>
  );
}

export function NuclearbatteryComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`P = P_0\,2^{-t/T}\,e^{-k\,t}`}
        reads={p("computed.power")}
        symbols={[
          symbol("P", "P", "W"),
          symbol("P_0", "P0", "W"),
          symbol("t", "t", "a"),
          symbol("T", "T", "a"),
          symbol("k", "k", "1/a"),
        ]}
      />
      <p>{p("computed.fit")}</p>
      <Equation
        tex={String.raw`A = \frac{P}{s}\left(\frac{r}{r_\text{J}}\right)^2`}
        reads={p("computed.area")}
        symbols={[
          symbol("A", "A", "m²"),
          symbol("P", "P", "W"),
          symbol("s", "s", "W/m²"),
          symbol("r", "r", "au"),
          symbol(JUPITER, "rJ", "au"),
        ]}
      />
      <p>{p("computed.way")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The answer, the two reasons for the slow loss, where the Sun gives out, and why it is this plutonium. */
export function NuclearbatteryTrick() {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "decay" | "thermocouple" | "coolingtower" | "slingshot") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.sun")}</p>
      <p>{p("sweet.twice")}</p>
      <p>{p("sweet.fuel")}</p>
      <p>
        {p("sweet.links")} {link("decay")}, {link("thermocouple")}, {link("coolingtower")}, {link("slingshot")}
      </p>
    </>
  );
}
