/**
 * The text below the play of the wheel in the wind: `WindturbineModel`, `WindturbineComputed`,
 * `WindturbineTrick`. The page holds the state and the play, `windturbine-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./windturbine-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.windturbine.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.windturbine.${key}`), symbol };
}

export function WindturbineModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`P_W = \tfrac12\,\rho\,A\,v_1^3`}
        reads={p("model.wind")}
        symbols={[
          symbol("P_W", "PW", "W"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("A", "A", "m²"),
          symbol("v_1", "v1", "m/s"),
        ]}
      />
      <p>{p("model.wind_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \begin{aligned} F\,v &= \rho A v\,(v_1 - v_2)\,v \\ &= \tfrac12\,\rho A v\,(v_1^2 - v_2^2) \end{aligned} \\[4pt] \Rightarrow\; v = \frac{v_1 + v_2}{2} \end{gathered}`}
        reads={p("model.middle")}
        symbols={[
          symbol("F", "F", "N"),
          symbol("v", "v", "m/s"),
          symbol("v_1", "v1", "m/s"),
          symbol("v_2", "v2", "m/s"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("A", "A", "m²"),
        ]}
      />
      <Equation
        tex={String.raw`c_P = \frac{1 + r}{2}\,(1 - r^2), \qquad r = \frac{v_2}{v_1}`}
        reads={p("model.share")}
        symbols={[symbol("c_P", "cP"), symbol("r", "r")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}c_P}{\mathrm{d}r} = \frac{(1 + r)(1 - 3r)}{2} = 0 \\[4pt] \Rightarrow\; r = \tfrac13, \quad c_P = \tfrac23 \cdot \tfrac89 = \tfrac{16}{27} \end{gathered}`}
        reads={p("model.best")}
        symbols={[symbol("c_P", "cP"), symbol("r", "r")]}
      />
      <p>{p("model.best_numbers")}</p>
      <p>{p("model.stop")}</p>
    </>
  );
}

export function WindturbineComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.machine_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} P(v_1) = \min\!\left(P_N,\; c_M\,\eta\,\tfrac12\,\rho\,A\,v_1^3\right) \\[4pt] 3\ \text{m/s} \le v_1 \le 25\ \text{m/s} \end{gathered}`}
        reads={p("computed.machine")}
        symbols={[
          symbol("P", "P", "W"),
          symbol("P_N", "PN", "W"),
          symbol("c_M", "cM"),
          symbol(String.raw`\eta`, "eta"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("A", "A", "m²"),
          symbol("v_1", "v1", "m/s"),
        ]}
      />
      <p>{p("computed.machine_numbers")}</p>
      <Equation
        tex={String.raw`f(v_1) = \frac{\pi}{2}\,\frac{v_1}{\bar v^2}\,e^{-\frac{\pi}{4}(v_1/\bar v)^2}`}
        reads={p("computed.often")}
        symbols={[symbol("f", "f", "s/m"), symbol("v_1", "v1", "m/s"), symbol(String.raw`\bar v`, "mean", "m/s")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} E = T \int P(v_1)\,f(v_1)\,\mathrm{d}v_1 \\[4pt] k = \frac{E}{T\,P_N} \end{gathered}`}
        reads={p("computed.year")}
        symbols={[
          symbol("E", "E", "J"),
          symbol("T", "T", "s"),
          symbol("k", "k"),
          symbol("P", "P", "W"),
          symbol("f", "f", "s/m"),
          symbol("P_N", "PN", "W"),
        ]}
      />
      <p>{p("computed.year_numbers")}</p>
      <p>{p("computed.drawing")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function WindturbineTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.real")}</p>
      <p>{p("sweet.year")}</p>
    </>
  );
}
