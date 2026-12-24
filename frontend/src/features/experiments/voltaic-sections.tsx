/**
 * The text below the play of current from a lemon: `VoltaicModel`,
 * `VoltaicComputed`, `VoltaicTrick`.
 *
 * Apart from `voltaic-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `voltaic-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SaltChart } from "./voltaic-views";

/** The words of the model and of its symbols. */
function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.voltaic.model.${key}`),
    s: (key: string) => t(`experiments.voltaic.symbols.${key}`),
  };
}

/** What happens at the two plates, and the voltage: the table's, Nernst's, the one read. */
function VoltageEquations() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{Zn} \to \mathrm{Zn^{2+}} + 2\,\mathrm{e^-} \\ 2\,\mathrm{H^+} + 2\,\mathrm{e^-} \to \mathrm{H_2} \end{gathered}`}
        reads={m("reaction")}
        symbols={[
          { tex: String.raw`\mathrm{Zn}`, meaning: s("Zn") },
          { tex: String.raw`\mathrm{Zn^{2+}}`, meaning: s("Zn2") },
          { tex: String.raw`\mathrm{e^-}`, meaning: s("e") },
          { tex: String.raw`\mathrm{H^+}`, meaning: s("H") },
          { tex: String.raw`\mathrm{H_2}`, meaning: s("H2") },
        ]}
      />
      <p>{m("table_intro")}</p>
      <Equation
        tex={String.raw`E_{\mathrm{tab}} = E^\circ_{+} - E^\circ_{-}`}
        reads={m("table")}
        symbols={[
          { tex: String.raw`E_{\mathrm{tab}}`, meaning: s("Etab"), unit: "V" },
          { tex: String.raw`E^\circ_{+}, E^\circ_{-}`, meaning: s("E0"), unit: "V" },
        ]}
      />
      <p>{m("table_numbers")}</p>
      <Equation
        tex={String.raw`E = E^\circ - \frac{R_g T}{2F}\,\ln\frac{[\mathrm{Zn^{2+}}]\,p_{\mathrm{H_2}}}{[\mathrm{H^+}]^2}`}
        reads={m("nernst")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "V" },
          { tex: String.raw`E^\circ`, meaning: s("Estd"), unit: "V" },
          { tex: "R_g", meaning: s("Rg"), unit: "J/(mol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "F", meaning: s("F"), unit: "C/mol" },
          { tex: String.raw`[\mathrm{Zn^{2+}}], [\mathrm{H^+}]`, meaning: s("conc"), unit: "mol/L" },
          { tex: String.raw`p_{\mathrm{H_2}}`, meaning: s("pH2"), unit: "atm" },
        ]}
      />
      <p>{m("nernst_numbers")}</p>
    </>
  );
}

/** The current through the lamp, its limit, and the zinc it costs. */
function CurrentEquations() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("current_intro")}</p>
      <Equation
        tex={String.raw`I = \frac{n\,E - U_D}{n\,r + R}`}
        reads={m("current")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "n", meaning: s("n") },
          { tex: "E", meaning: s("E"), unit: "V" },
          { tex: "U_D", meaning: s("UD"), unit: "V" },
          { tex: "r", meaning: s("r"), unit: "Ω" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
        ]}
      />
      <p>{m("current_numbers")}</p>
      <Equation
        tex={String.raw`I < \frac{E}{r}, \qquad P_1 \le \frac{E^2}{4r}`}
        reads={m("limit")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "E", meaning: s("E"), unit: "V" },
          { tex: "r", meaning: s("r"), unit: "Ω" },
          { tex: "P_1", meaning: s("P1"), unit: "W" },
        ]}
      />
      <p>{m("limit_numbers")}</p>
      <Equation
        tex={String.raw`m = \frac{I\,t\,M}{2F}`}
        reads={m("faraday")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "g" },
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "M", meaning: s("M"), unit: "g/mol" },
          { tex: "F", meaning: s("F"), unit: "C/mol" },
        ]}
      />
      <p>{m("faraday_numbers")}</p>
    </>
  );
}

export function VoltaicModel() {
  return (
    <>
      <VoltageEquations />
      <CurrentEquations />
    </>
  );
}

export function VoltaicComputed() {
  const { t } = useTranslation();
  const { s } = useWords();
  const c = (key: string) => t(`experiments.voltaic.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}m}{\mathrm{d}t} = \frac{M}{2F}\,I, \qquad \frac{\mathrm{d}V}{\mathrm{d}t} = \frac{R_g T}{2F\,p}\,I`}
        reads={c("rates")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "g" },
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "M", meaning: s("M"), unit: "g/mol" },
          { tex: "F", meaning: s("F"), unit: "C/mol" },
          { tex: "R_g", meaning: s("Rg"), unit: "J/(mol·K)" },
          { tex: "T", meaning: s("Tgas"), unit: "K" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function VoltaicTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.voltaic.sweet.trick")}</p>
      <p>{t("experiments.voltaic.sweet.proof")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SaltChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.voltaic.trick.caption")}
        </figcaption>
      </figure>
    </>
  );
}
