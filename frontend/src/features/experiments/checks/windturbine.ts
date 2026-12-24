import { exhibitChecks } from "../check-types";
import cases from "./windturbine.json";

export const CHECKS = exhibitChecks(cases, {
  betz: {
    tex: String.raw`c_P = \frac{1 + r}{2}\,(1 - r^2) = \frac{16}{27}, \qquad r = \tfrac13`,
    symbols: [
      { tex: "c_P", key: "windturbine_cP" },
      { tex: "r", key: "windturbine_r" },
    ],
  },
  two_thirds: {
    tex: String.raw`d_1 = d\,\sqrt{\frac{A_1}{A}} = d\,\sqrt{\tfrac23}`,
    symbols: [
      { tex: "d_1", key: "windturbine_d1", unit: "m" },
      { tex: "d", key: "windturbine_d", unit: "m" },
      { tex: "A_1", key: "windturbine_A1", unit: "m²" },
      { tex: "A", key: "windturbine_A", unit: "m²" },
    ],
  },
  eightfold: {
    tex: String.raw`\frac{P_W(25\ \text{m/s})}{P_W(12.5\ \text{m/s})} = 2^3`,
    symbols: [{ tex: "P_W", key: "windturbine_PW", unit: "W" }],
  },
  table: {
    tex: String.raw`P = c_M\,\eta\,\tfrac12\,\rho\,A\,v_1^3`,
    symbols: [
      { tex: "P", key: "windturbine_P", unit: "W" },
      { tex: "c_M", key: "windturbine_cM" },
      { tex: String.raw`\eta`, key: "windturbine_eta" },
      { tex: String.raw`\rho`, key: "windturbine_rho", unit: "kg/m³" },
      { tex: "A", key: "windturbine_A", unit: "m²" },
      { tex: "v_1", key: "windturbine_v1", unit: "m/s" },
    ],
  },
  rated: {
    tex: String.raw`v_N = \left(\frac{P_N}{c_M\,\eta\,\tfrac12\,\rho\,A}\right)^{1/3}`,
    symbols: [
      { tex: "v_N", key: "windturbine_vN", unit: "m/s" },
      { tex: "P_N", key: "windturbine_PN", unit: "W" },
      { tex: "c_M", key: "windturbine_cM" },
      { tex: String.raw`\eta`, key: "windturbine_eta" },
      { tex: String.raw`\rho`, key: "windturbine_rho", unit: "kg/m³" },
      { tex: "A", key: "windturbine_A", unit: "m²" },
    ],
  },
  year: {
    tex: String.raw`k = \left(\frac{2\,\bar v}{\sqrt{\pi}\,v_N}\right)^{3} \left[\gamma\!\left(\tfrac52, s\right)\right]_{s(3)}^{s(v_N)} + e^{-s(v_N)} - e^{-s(25)}, \qquad s(v) = \frac{\pi}{4}\,\frac{v^2}{\bar v^2}`,
    symbols: [
      { tex: "k", key: "windturbine_k" },
      { tex: String.raw`\bar v`, key: "windturbine_mean", unit: "m/s" },
      { tex: "v_N", key: "windturbine_vN", unit: "m/s" },
      { tex: String.raw`\gamma`, key: "windturbine_gamma" },
      { tex: "s", key: "windturbine_s" },
    ],
  },
});
