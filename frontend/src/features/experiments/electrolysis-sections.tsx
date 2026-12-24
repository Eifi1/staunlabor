/**
 * The text below the play of water taken apart into two gases:
 * `ElectrolysisModel`, `ElectrolysisComputed`, `ElectrolysisTrick`.
 *
 * Apart from `electrolysis-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `electrolysis-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./electrolysis-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.electrolysis.${part}.${key}`);
}

/** What happens at the two wires, and the two together. */
function ReactionEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} 4\,\mathrm{H_2O} + 4\,\mathrm{e^-} \rightarrow 2\,\mathrm{H_2} + 4\,\mathrm{OH^-} \\ 2\,\mathrm{H_2O} \rightarrow \mathrm{O_2} + 4\,\mathrm{H^+} + 4\,\mathrm{e^-} \end{gathered}`}
        reads={m("halves")}
        symbols={[
          { tex: String.raw`\mathrm{H_2O}`, meaning: s("H2O") },
          { tex: String.raw`\mathrm{e^-}`, meaning: s("e") },
          { tex: String.raw`\mathrm{H_2}`, meaning: s("H2") },
          { tex: String.raw`\mathrm{O_2}`, meaning: s("O2") },
          { tex: String.raw`\mathrm{OH^-}`, meaning: s("OH") },
          { tex: String.raw`\mathrm{H^+}`, meaning: s("Hplus") },
        ]}
      />
      <Equation
        tex={String.raw`2\,\mathrm{H_2O} \rightarrow 2\,\mathrm{H_2} + \mathrm{O_2}`}
        reads={m("whole")}
        symbols={[
          { tex: String.raw`\mathrm{H_2O}`, meaning: s("H2O") },
          { tex: String.raw`\mathrm{H_2}`, meaning: s("H2") },
          { tex: String.raw`\mathrm{O_2}`, meaning: s("O2") },
        ]}
      />
      <p>{m("salt")}</p>
    </>
  );
}

/** From the charge to the moles, and from the moles to the room they take. */
function GasEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`n = \frac{I\,t}{z\,F}`}
        reads={m("faraday")}
        symbols={[
          { tex: "n", meaning: s("n"), unit: "mol" },
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "z", meaning: s("z") },
          { tex: "F", meaning: s("F"), unit: "C/mol" },
        ]}
      />
      <Equation
        tex={String.raw`V = n\,\frac{R\,T}{p}, \qquad \frac{V_{\mathrm{H_2}}}{V_{\mathrm{O_2}}} = \frac{z_{\mathrm{O_2}}}{z_{\mathrm{H_2}}} = \frac{4}{2} = 2`}
        reads={m("volume")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "n", meaning: s("n"), unit: "mol" },
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "z", meaning: s("z") },
        ]}
      />
      <p>{m("volume_numbers")}</p>
      <p>{m("history")}</p>
    </>
  );
}

/** The least voltage, and what a kilogram of hydrogen takes. */
function EnergyEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`U_{\min} = \frac{\Delta G}{2F} = \frac{237\,240}{2 \cdot 96\,485}\ \mathrm{V} = 1.23\ \mathrm{V}`}
        reads={m("least")}
        symbols={[
          { tex: String.raw`U_{\min}`, meaning: s("Umin"), unit: "V" },
          { tex: String.raw`\Delta G`, meaning: s("G"), unit: "J/mol" },
          { tex: "F", meaning: s("F"), unit: "C/mol" },
        ]}
      />
      <p>{m("least_real")}</p>
      <Equation
        tex={String.raw`\begin{gathered} w = \frac{2\,F\,U}{M}, \qquad \eta = \frac{U_{\mathrm{H}}}{U} \\[4pt] U_{\mathrm{H}} = \frac{\Delta H}{2F} = 1.48\ \mathrm{V} \end{gathered}`}
        reads={m("work")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "J/kg" },
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "M", meaning: s("M"), unit: "kg/mol" },
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: String.raw`U_{\mathrm{H}}`, meaning: s("UH"), unit: "V" },
          { tex: String.raw`\Delta H`, meaning: s("dH"), unit: "J/mol" },
          { tex: "F", meaning: s("F"), unit: "C/mol" },
        ]}
      />
      <p>{m("work_numbers")}</p>
      <p>{m("safety")}</p>
    </>
  );
}

export function ElectrolysisModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <ReactionEquations />
      <GasEquations />
      <EnergyEquations />
    </>
  );
}

export function ElectrolysisComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}Q}{\mathrm{d}t} = I \\[4pt] V_{\mathrm{H_2}} = \frac{Q}{2F}\,\frac{R\,T}{p}, \quad V_{\mathrm{O_2}} = \frac{Q}{4F}\,\frac{R\,T}{p} \end{gathered}`}
        reads={c("charge")}
        symbols={[
          { tex: "Q", meaning: s("Q"), unit: "C" },
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "F", meaning: s("F"), unit: "C/mol" },
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ElectrolysisTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.electrolysis.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}
