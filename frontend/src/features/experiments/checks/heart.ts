import { exhibitChecks } from "../check-types";
import cases from "./heart.json";

export const CHECKS = exhibitChecks(cases, {
  mean: {
    tex: String.raw`\bar{P} \approx \dot{V} \times R = f\,V_s\,R`,
    symbols: [
      { tex: String.raw`\bar{P}`, key: "heart_Pmean", unit: "mmHg" },
      { tex: String.raw`\dot{V}`, key: "heart_CO", unit: "ml/s" },
      { tex: "R", key: "heart_R", unit: "mmHg·s/ml" },
      { tex: "f", key: "heart_f", unit: "1/s" },
      { tex: "V_s", key: "heart_Vs", unit: "ml" },
    ],
  },
  decay: {
    tex: String.raw`\frac{P(t)}{P(t_d)} = e^{-(t - t_d)/(R\,C)}, \qquad t - t_d = 2T - T_s`,
    symbols: [
      { tex: "P(t_d)", key: "heart_Ptd", unit: "mmHg" },
      { tex: "t - t_d", key: "heart_since", unit: "s" },
      { tex: "R", key: "heart_R", unit: "mmHg·s/ml" },
      { tex: "C", key: "heart_C", unit: "ml/mmHg" },
      { tex: "T", key: "heart_T", unit: "s" },
      { tex: "T_s", key: "heart_Ts", unit: "s" },
    ],
  },
  tau: {
    tex: String.raw`\tau = R\,C \approx k'\,T\,\frac{\bar{P}}{P_s - P_d}, \qquad k' = 0.64`,
    symbols: [
      { tex: String.raw`\tau`, key: "heart_tau", unit: "s" },
      { tex: "k'", key: "heart_k" },
      { tex: "T", key: "heart_T", unit: "s" },
      { tex: String.raw`\bar{P}`, key: "heart_Pmean", unit: "mmHg" },
      { tex: "P_s - P_d", key: "heart_PP", unit: "mmHg" },
    ],
  },
  stored: {
    tex: String.raw`\Delta V = C\,\bigl(P(T_s) - P(0)\bigr) \approx 35\ \mathrm{ml}`,
    symbols: [
      { tex: String.raw`\Delta V`, key: "heart_dV", unit: "ml" },
      { tex: "C", key: "heart_C", unit: "ml/mmHg" },
      { tex: "P(T_s), P(0)", key: "heart_Pends", unit: "mmHg" },
    ],
  },
  sv_pp: {
    tex: String.raw`\frac{V_s/(P_s - P_d)}{C} \le 1.6`,
    symbols: [
      { tex: "V_s", key: "heart_Vs", unit: "ml" },
      { tex: "P_s - P_d", key: "heart_PP", unit: "mmHg" },
      { tex: "C", key: "heart_C", unit: "ml/mmHg" },
    ],
  },
});
