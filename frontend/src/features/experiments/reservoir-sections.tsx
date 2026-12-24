/**
 * The text below the lake for a battery's play: `ReservoirModel`, `ReservoirComputed`, `ReservoirTrick`.
 * The page holds the state and the play, `reservoir-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { WaterView } from "./reservoir-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.reservoir.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.reservoir.${key}`), symbol };
}

export function ReservoirModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`E = \eta\,\rho\,g\,V H`}
        reads={p("model.energy")}
        symbols={[
          symbol("E", "E", "J"),
          symbol(String.raw`\eta`, "eta"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("V", "V", "m³"),
          symbol("H", "H", "m"),
        ]}
      />
      <p>{p("model.energy_numbers")}</p>
      <Equation
        tex={String.raw`h = f\,\frac{L}{D}\,\frac{v^2}{2g}, \qquad v = \frac{4\,Q}{\pi D^2}`}
        reads={p("model.friction")}
        symbols={[
          symbol("h", "h", "m"),
          symbol("f", "f"),
          symbol("L", "L", "m"),
          symbol("D", "D", "m"),
          symbol("v", "v", "m/s"),
          symbol("Q", "Q", "m³/s"),
        ]}
      />
      <p>{p("model.friction_numbers")}</p>
      <Equation
        tex={String.raw`P_\uparrow = \frac{\rho\,g\,Q\,(H + h)}{\eta}, \qquad P_\downarrow = \eta\,\rho\,g\,Q\,(H - h)`}
        reads={p("model.power")}
        symbols={[
          symbol(String.raw`P_\uparrow`, "Pup", "W"),
          symbol(String.raw`P_\downarrow`, "Pdown", "W"),
          symbol("Q", "Q", "m³/s"),
          symbol("h", "h", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{E_\text{out}}{E_\text{in}} = \eta^2\,\frac{H - h_\downarrow}{H + h_\uparrow}`}
        reads={p("model.cycle")}
        symbols={[
          symbol(String.raw`E_\text{out}`, "Eout", "J"),
          symbol(String.raw`E_\text{in}`, "Ein", "J"),
          symbol(String.raw`h_\downarrow, h_\uparrow`, "hh", "m"),
        ]}
      />
      <p>{p("model.cycle_numbers")}</p>
    </>
  );
}

export function ReservoirComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.day_intro")}</p>
      <Equation
        tex={String.raw`V_{i+1} = V_i + Q_i\,\Delta t`}
        reads={p("computed.account")}
        symbols={[symbol("V_i", "Vi", "m³"), symbol("Q_i", "Qi", "m³/s"), symbol(String.raw`\Delta t`, "dt", "s")]}
      />
      <Equation
        tex={String.raw`\frac{P(t)}{\bar P} = 1 + 0.25 \cos\frac{2\pi (t - 16)}{24} + 0.15 \cos\frac{2\pi (t - 7.5)}{12}`}
        reads={p("computed.use")}
        symbols={[symbol("P(t)", "Pt", "W"), symbol(String.raw`\bar P`, "Pmean", "W"), symbol("t", "t", "h")]}
      />
      <p>{p("computed.sun")}</p>
      <Equation
        tex={String.raw`\frac{1}{\sqrt f} = -2 \log_{10} \frac{\varepsilon}{3.7\,D}`}
        reads={p("computed.rough")}
        symbols={[symbol("f", "f"), symbol(String.raw`\varepsilon`, "eps", "m"), symbol("D", "D", "m")]}
      />
      <Equation
        tex={String.raw`P_\text{max} = \eta\,\rho\,g\,Q\,\tfrac{2}{3} H, \qquad h = \tfrac{1}{3} H`}
        reads={p("computed.most")}
        symbols={[
          symbol(String.raw`P_\text{max}`, "Pmax", "W"),
          symbol("Q", "Qmost", "m³/s"),
          symbol("H", "H", "m"),
          symbol("h", "h", "m"),
        ]}
      />
      <p>{p("computed.fit")}</p>
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ReservoirTrick({ headM }: { headM: number | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {headM !== null && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <WaterView headM={headM} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.sun")}</p>
      <p>{p("sweet.nant")}</p>
      <p>{p("sweet.season")}</p>
    </>
  );
}
