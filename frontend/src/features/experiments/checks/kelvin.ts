import { exhibitChecks } from "../check-types";
import cases from "./kelvin.json";

export const CHECKS = exhibitChecks(cases, {
  growth: {
    tex: String.raw`U(t) = U_0\,e^{bt}, \qquad b = \frac{m\,n\,C_\mathrm{ind}}{C_L}, \quad m = \frac{R_g}{R_L + R_g} = 1`,
    symbols: [
      { tex: "U", key: "kelvin_between", unit: "V" },
      { tex: "U_0", key: "kelvin_start", unit: "V" },
      { tex: "b", key: "kelvin_b", unit: "1/s" },
      { tex: "n", key: "kelvin_n", unit: "1/s" },
      { tex: String.raw`C_\mathrm{ind}`, key: "kelvin_cind", unit: "F" },
      { tex: "C_L", key: "kelvin_cl", unit: "F" },
      { tex: "R_L, R_g", key: "kelvin_resistors", unit: "Ω" },
      { tex: "t", key: "kelvin_t", unit: "s" },
    ],
  },
  fades: {
    tex: String.raw`U_1 + U_2 = 2\,c_1\,e^{-bt}, \qquad c_1 = \tfrac{1}{2}\,(x_{0,1} + x_{0,2})`,
    symbols: [
      { tex: "U_1, U_2", key: "kelvin_cans", unit: "V" },
      { tex: "x_{0,1}, x_{0,2}", key: "kelvin_x0", unit: "V" },
      { tex: "b", key: "kelvin_b", unit: "1/s" },
      { tex: "t", key: "kelvin_t", unit: "s" },
    ],
  },
  breakdown: {
    tex: String.raw`V_b = E_b\,d, \qquad E_b \approx 3\ \mathrm{MV/m} = 3\ \mathrm{kV/mm}`,
    symbols: [
      { tex: "V_b", key: "kelvin_vb", unit: "V" },
      { tex: "E_b", key: "kelvin_eb", unit: "V/m" },
      { tex: "d", key: "kelvin_gap", unit: "m" },
    ],
  },
  interval: {
    tex: String.raw`V_r\,e^{bT} = V_b \quad\Longrightarrow\quad T = \frac{1}{b}\,\ln\frac{V_b}{V_r}`,
    symbols: [
      { tex: "T", key: "kelvin_interval", unit: "s" },
      { tex: "V_r", key: "kelvin_vr", unit: "V" },
      { tex: "V_b", key: "kelvin_vb", unit: "V" },
      { tex: "b", key: "kelvin_b", unit: "1/s" },
    ],
  },
  energy: {
    tex: String.raw`\frac{C}{2}\left(U_1^2 + U_2^2\right) - \frac{C}{2}\left(x_{0,1}^2 + x_{0,2}^2\right) = \int_0^t n\,\left(q_1 U_1 + q_2 U_2\right) dt'`,
    symbols: [
      { tex: "C", key: "kelvin_cl", unit: "F" },
      { tex: "U_1, U_2", key: "kelvin_cans", unit: "V" },
      { tex: "x_{0,1}, x_{0,2}", key: "kelvin_x0", unit: "V" },
      { tex: "q_1, q_2", key: "kelvin_q", unit: "C" },
      { tex: "n", key: "kelvin_n", unit: "1/s" },
      { tex: "t", key: "kelvin_t", unit: "s" },
    ],
  },
});
