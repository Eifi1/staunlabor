/**
 * The text below the play of glass from sand: `GlassmakingModel`, `GlassmakingComputed`, `GlassmakingTrick`.
 *
 * Apart from `glassmaking-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `glassmaking-views.tsx` the drawings.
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
    meaning: t(`experiments.glassmaking.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.glassmaking.${key}`), symbol };
}

export function GlassmakingModel() {
  const { t } = useTranslation();
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.sand")}</p>
      <p>{p("model.soda")}</p>
      <p>{p("model.lime")}</p>
      <p>{p("model.cool")}</p>
      <p>{p("model.lump")}</p>
      <Equation
        tex={String.raw`\begin{gathered} h = H\,\frac{\ln(1 + K)}{K} \\ K = \frac{\rho\,g\,H\,t}{3\,\eta} \end{gathered}`}
        reads={p("model.sinks")}
        symbols={[
          symbol("h", "h", "m"),
          symbol("H", "H", "m"),
          symbol("K", "K"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("t", "t", "s"),
          symbol(String.raw`\eta`, "eta", "Pa·s"),
        ]}
      />
      <p>
        {p("model.link_windowglass")}{" "}
        <TextLink href={exhibitEntry("windowglass").path}>{t("experiments.exhibits.windowglass.title")}</TextLink>
      </p>
    </>
  );
}

export function GlassmakingComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.points")}</p>
      <Equation
        tex={String.raw`\begin{aligned} T_{1.5} = {} & 1824.497 \\ & - 30.610\,n + 0.27887\,n^2 \\ & - 17.453\,c + 0.12038\,c^2 \\ & + 0.19254\,n\,c \end{aligned}`}
        reads={p("computed.isokom")}
        symbols={[symbol("T_{1.5}", "T15", "°C"), symbol("n", "n", "mol%"), symbol("c", "c", "mol%")]}
      />
      <Equation
        tex={String.raw`\log_{10} \eta = A + \frac{B}{T - T_0}`}
        reads={p("computed.vft")}
        symbols={[
          symbol(String.raw`\eta`, "eta", "Pa·s"),
          symbol("T", "T", "°C"),
          symbol("A", "A"),
          symbol("B", "B", "°C"),
          symbol("T_0", "T0", "°C"),
        ]}
      />
      <Equation
        tex={String.raw`\log_{10} \eta = -8.60 + \frac{E}{R\,T_K \ln 10}`}
        reads={p("computed.silica")}
        symbols={[
          symbol(String.raw`\eta`, "eta", "Pa·s"),
          symbol("E", "E", "J/mol"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("T_K", "TK", "K"),
        ]}
      />
      <p>{p("computed.range")}</p>
      <Equation
        tex={String.raw`m = \frac{1000 \cdot 44.0\,(n + c)}{60.1\,s + 62.0\,n + 56.1\,c}`}
        reads={p("computed.gas")}
        symbols={[
          symbol("m", "m", "g/kg"),
          symbol("n", "n", "mol%"),
          symbol("c", "c", "mol%"),
          symbol("s", "s", "mol%"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function GlassmakingTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.bridges")}</p>
      <Equation
        tex={String.raw`f = \frac{n + c}{2\,s}`}
        reads={p("sweet.share")}
        symbols={[symbol("f", "f"), symbol("n", "n", "mol%"), symbol("c", "c", "mol%"), symbol("s", "s", "mol%")]}
      />
      <p>{p("sweet.leverage")}</p>
      <p>{p("sweet.short")}</p>
    </>
  );
}
