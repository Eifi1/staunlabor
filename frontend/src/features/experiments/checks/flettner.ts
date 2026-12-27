import { exhibitChecks } from "../check-types";
import cases from "./flettner.json";

export const CHECKS = exhibitChecks(cases, {
  trial: {
    tex: String.raw`q = \left(\frac{V_1}{V_0}\right)^{3} \frac{P_0}{P_1}`,
    symbols: [
      { tex: "q", key: "flettner_q" },
      { tex: "V_1", key: "flettner_V1", unit: "kn" },
      { tex: "V_0", key: "flettner_V0", unit: "kn" },
      { tex: "P_0", key: "flettner_P0", unit: "W" },
      { tex: "P_1", key: "flettner_P1", unit: "W" },
    ],
  },
  lift: {
    tex: String.raw`c_L = \frac{L}{\tfrac{1}{2}\,\rho\,A\,u^2}`,
    symbols: [
      { tex: "c_L", key: "flettner_cL" },
      { tex: "L", key: "flettner_L", unit: "N" },
      { tex: String.raw`\rho`, key: "flettner_rho", unit: "kg/m³" },
      { tex: "A", key: "flettner_A", unit: "m²" },
      { tex: "u", key: "flettner_u", unit: "m/s" },
    ],
  },
  ratio: {
    tex: String.raw`r = \frac{\pi\,d\,n}{u}`,
    symbols: [
      { tex: "r", key: "flettner_r" },
      { tex: "d", key: "flettner_d", unit: "m" },
      { tex: "n", key: "flettner_n", unit: "1/s" },
      { tex: "u", key: "flettner_u", unit: "m/s" },
    ],
  },
  speed: {
    tex: String.raw`V = V_a \sqrt{\frac{T}{R_a}}`,
    symbols: [
      { tex: "V", key: "flettner_V", unit: "kn" },
      { tex: "V_a", key: "flettner_Va", unit: "kn" },
      { tex: "T", key: "flettner_T", unit: "N" },
      { tex: "R_a", key: "flettner_Ra", unit: "N" },
    ],
  },
  balance: {
    tex: String.raw`T = \frac{\eta\,P_0}{V_0} \left(\frac{V}{V_0}\right)^{2}`,
    symbols: [
      { tex: "T", key: "flettner_T", unit: "N" },
      { tex: String.raw`\eta`, key: "flettner_eta" },
      { tex: "P_0", key: "flettner_P0", unit: "W" },
      { tex: "V", key: "flettner_V", unit: "m/s" },
      { tex: "V_0", key: "flettner_V0", unit: "m/s" },
    ],
  },
  close: {
    tex: String.raw`\tan\beta_0 = \frac{c_D}{c_L}`,
    symbols: [
      { tex: String.raw`\beta_0`, key: "flettner_beta0", unit: "°" },
      { tex: "c_D", key: "flettner_cD" },
      { tex: "c_L", key: "flettner_cL" },
    ],
  },
});
