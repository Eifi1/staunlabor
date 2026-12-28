/**
 * The text below the light-bulb person's play: `CandlepowerModel`, `CandlepowerComputed`, `CandlepowerTrick`.
 *
 * Apart from `candlepower-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `candlepower-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

const DAY = String.raw`t_\text{d}`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.candlepower.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.candlepower.${key}`), symbol };
}

export function CandlepowerModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`P_0 = \frac{a\,m + b}{t_\text{d}}`}
        reads={p("model.rest")}
        symbols={[
          symbol("P_0", "P0", "W"),
          symbol("a", "a", "J/kg"),
          symbol("m", "m", "kg"),
          symbol("b", "b", "J"),
          symbol(DAY, "td", "s"),
        ]}
      />
      <p>{p("model.spread")}</p>
      <Equation
        tex={String.raw`P = f\,P_0`}
        reads={p("model.activity")}
        symbols={[symbol("P", "P", "W"), symbol("f", "f"), symbol("P_0", "P0", "W")]}
      />
      <p>{p("model.heat")}</p>
    </>
  );
}

export function CandlepowerComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`E = \sum_i P_i\,t_i`}
        reads={p("computed.day")}
        symbols={[symbol("E", "E", "J"), symbol("P_i", "Pi", "W"), symbol("t_i", "ti", "s")]}
      />
      <Equation
        tex={String.raw`P_\text{H} = N\,f\,P_0`}
        reads={p("computed.hall")}
        symbols={[
          symbol(String.raw`P_\text{H}`, "PH", "W"),
          symbol("N", "N"),
          symbol("f", "f"),
          symbol("P_0", "P0", "W"),
        ]}
      />
      <p>{p("computed.air")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The answer, a food label read as watts, and why a person is not as hot as a bulb. */
export function CandlepowerTrick() {
  const { p, symbol } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "pedal" | "foodenergy" | "shrew") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <Equation
        tex={String.raw`\bar P = \frac{E}{t_\text{d}}`}
        reads={p("sweet.label")}
        symbols={[symbol(String.raw`\bar P`, "mean", "W"), symbol("E", "E", "J"), symbol(DAY, "td", "s")]}
      />
      <Equation
        tex={String.raw`q = \frac{P}{A}`}
        reads={p("sweet.skin")}
        symbols={[symbol("q", "q", "W/m²"), symbol("P", "P", "W"), symbol("A", "A", "m²")]}
      />
      <p>{p("sweet.station")}</p>
      <p>
        {p("sweet.links")} {link("pedal")}, {link("foodenergy")}, {link("shrew")}
      </p>
    </>
  );
}
