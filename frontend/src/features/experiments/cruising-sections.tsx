/**
 * The text below the play of the car on its way: `CruisingModel`, `CruisingComputed`,
 * `CruisingTrick`. The page holds the state and the play, `cruising-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./cruising-views";
import type { Car } from "./simulate/cruising";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.cruising.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.cruising.${key}`), symbol };
}

export function CruisingModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`F_R = c_R\,m\,g`}
        reads={p("model.tyres")}
        symbols={[symbol("F_R", "FR", "N"), symbol("c_R", "cR"), symbol("m", "m", "kg"), symbol("g", "g", "m/s²")]}
      />
      <Equation
        tex={String.raw`F_L = \tfrac12\,\rho\,c_w A\,(v + w)^2`}
        reads={p("model.air")}
        symbols={[
          symbol("F_L", "FL", "N"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("c_w A", "cwA", "m²"),
          symbol("v", "v", "m/s"),
          symbol("w", "w", "m/s"),
        ]}
      />
      <p>{p("model.air_numbers")}</p>
      <Equation
        tex={String.raw`\frac{E}{s} = \frac{F_R + F_L}{\eta} + \frac{P_N}{v}`}
        reads={p("model.way")}
        symbols={[
          symbol("E", "E", "J"),
          symbol("s", "s", "m"),
          symbol("F_R", "FR", "N"),
          symbol("F_L", "FL", "N"),
          symbol(String.raw`\eta`, "eta"),
          symbol("P_N", "PN", "W"),
          symbol("v", "v", "m/s"),
        ]}
      />
      <p>{p("model.way_numbers")}</p>
      <Equation
        tex={String.raw`P_L = F_L\,v = \tfrac12\,\rho\,c_w A\,(v + w)^2\,v`}
        reads={p("model.power")}
        symbols={[
          symbol("P_L", "PL", "W"),
          symbol("F_L", "FL", "N"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("c_w A", "cwA", "m²"),
          symbol("v", "v", "m/s"),
          symbol("w", "w", "m/s"),
        ]}
      />
      <p>{p("model.wind")}</p>
    </>
  );
}

export function CruisingComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`F_L = F_R \;\Rightarrow\; v_= = \sqrt{\frac{2\,c_R\,m\,g}{\rho\,c_w A}} - w`}
        reads={p("computed.equal")}
        symbols={[
          symbol("v_=", "vequal", "m/s"),
          symbol("F_L", "FL", "N"),
          symbol("F_R", "FR", "N"),
          symbol("c_R", "cR"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("c_w A", "cwA", "m²"),
          symbol("w", "w", "m/s"),
        ]}
      />
      <Equation
        tex={String.raw`\rho\,c_w A\,(v_* + w)\,v_*^2 = \eta\,P_N`}
        reads={p("computed.best")}
        symbols={[
          symbol("v_*", "vbest", "m/s"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("c_w A", "cwA", "m²"),
          symbol("w", "w", "m/s"),
          symbol(String.raw`\eta`, "eta"),
          symbol("P_N", "PN", "W"),
        ]}
      />
      <p>{p("computed.best_numbers")}</p>
      <p>{p("computed.measured")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** `car` is the page's start: the drawing keeps to it, whatever the sliders say. */
export function CruisingTrick({ car }: { car: Car | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      {car && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView car={car} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.wind")}</p>
      <p>{p("sweet.real")}</p>
    </>
  );
}
