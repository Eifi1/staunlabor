import { exhibitChecks } from "../check-types";
import cases from "./ionwind.json";

const CURRENT = { tex: "I", key: "ionwind_I", unit: "A" };
const MOBILITY = { tex: String.raw`\mu`, key: "ionwind_mu", unit: "m²/(V·s)" };
const FIELD = { tex: String.raw`\varepsilon_0`, key: "ionwind_eps", unit: "F/m" };
const VOLTAGE = { tex: "V", key: "ionwind_V", unit: "V" };
const ONSET = { tex: "V_0", key: "ionwind_V0", unit: "V" };
const GAP = { tex: "d", key: "ionwind_d", unit: "m" };
const FACE = { tex: "A", key: "ionwind_A", unit: "m²" };
const PUSH = { tex: "F", key: "ionwind_F", unit: "N" };
const AIR = { tex: String.raw`\rho`, key: "ionwind_rho", unit: "kg/m³" };

export const CHECKS = exhibitChecks(cases, {
  current: {
    tex: String.raw`\begin{gathered} I = \frac{9\,\mu\,\varepsilon_0\,(V - V_0)^2}{8\,d^3}\,A \\[4pt] V - V_0 = 13\,000\ \text{V} \end{gathered}`,
    symbols: [CURRENT, MOBILITY, FIELD, VOLTAGE, ONSET, GAP, FACE],
  },
  wind: {
    tex: String.raw`v = \sqrt{\frac{2\,I\,d}{\mu\,\rho\,A}}`,
    symbols: [{ tex: "v", key: "ionwind_v", unit: "m/s" }, CURRENT, GAP, MOBILITY, AIR, FACE],
  },
  wire: {
    tex: String.raw`\begin{gathered} F = \frac{9\,\varepsilon_0\,(V - V_0)^2}{8\,d^2}\,A \\[4pt] A = 1\ \text{m} \cdot d \end{gathered}`,
    symbols: [PUSH, FIELD, VOLTAGE, ONSET, GAP, FACE],
  },
  share: {
    tex: String.raw`\eta = \frac{1}{I\,V}\sqrt{\frac{F^3}{2\,\rho\,A}}`,
    symbols: [{ tex: String.raw`\eta`, key: "ionwind_eta" }, CURRENT, VOLTAGE, PUSH, AIR, FACE],
  },
  economy: {
    tex: String.raw`\frac{F}{P} = \frac{I\,d/\mu}{I\,V} = \frac{d}{\mu\,V}`,
    symbols: [PUSH, { tex: "P", key: "ionwind_P", unit: "W" }, CURRENT, GAP, MOBILITY, VOLTAGE],
  },
  ion: {
    tex: String.raw`\frac{p_\text{air}}{p_\text{vac}} = \frac{e\,d/\mu}{\sqrt{2\,e\,m\,V}}`,
    symbols: [
      { tex: String.raw`p_\text{air}`, key: "ionwind_pair", unit: "N·s" },
      { tex: String.raw`p_\text{vac}`, key: "ionwind_pvac", unit: "N·s" },
      { tex: "e", key: "ionwind_e", unit: "C" },
      GAP,
      MOBILITY,
      { tex: "m", key: "ionwind_m", unit: "kg" },
      VOLTAGE,
    ],
  },
});
