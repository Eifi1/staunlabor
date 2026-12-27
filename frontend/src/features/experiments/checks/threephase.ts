import { exhibitChecks } from "../check-types";
import cases from "./threephase.json";

const CURRENTS = { tex: String.raw`I_1,\, I_2,\, I_3`, key: "threephase_I", unit: "A" };
const NEUTRAL = { tex: "I_N", key: "threephase_IN", unit: "A" };
const VOLTS = { tex: "U", key: "threephase_U", unit: "V" };

export const CHECKS = exhibitChecks(cases, {
  alike: {
    tex: String.raw`\begin{gathered} I_1 = I_2 = I_3 \\ \Rightarrow\; I_N = 0 \end{gathered}`,
    symbols: [CURRENTS, NEUTRAL],
  },
  unlike: {
    tex: String.raw`\begin{aligned} I_N^2 = {} & I_1^2 + I_2^2 + I_3^2 \\ & - I_1 I_2 - I_1 I_3 - I_2 I_3 \end{aligned}`,
    symbols: [NEUTRAL, CURRENTS],
  },
  between: {
    tex: String.raw`U_{12} = \sqrt{3}\;U`,
    symbols: [{ tex: "U_{12}", key: "threephase_U12", unit: "V" }, VOLTS],
  },
  steady: {
    tex: String.raw`P = \frac{3\,U^2}{R}`,
    symbols: [{ tex: "P", key: "threephase_P", unit: "W" }, VOLTS, { tex: "R", key: "threephase_R", unit: "Ω" }],
  },
  half: {
    tex: String.raw`w = \frac{3\,I^2}{6\,I^2} = \frac{1}{2}`,
    symbols: [
      { tex: "w", key: "threephase_w" },
      { tex: "I", key: "threephase_I_each", unit: "A" },
    ],
  },
  missing: {
    tex: String.raw`\begin{gathered} U_S = \frac{P_1 U_1 + P_2 U_2 + P_3 U_3}{P_1 + P_2 + P_3} \\[0.4em] U_{H3} = |U_3 - U_S| \end{gathered}`,
    symbols: [
      { tex: "U_S", key: "threephase_US", unit: "V" },
      { tex: String.raw`U_1,\, U_2,\, U_3`, key: "threephase_Uk", unit: "V" },
      { tex: String.raw`P_1,\, P_2,\, P_3`, key: "threephase_Pk", unit: "W" },
      { tex: "U_{H3}", key: "threephase_UH", unit: "V" },
    ],
  },
});
