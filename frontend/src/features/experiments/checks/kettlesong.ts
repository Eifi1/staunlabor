import { exhibitChecks } from "../check-types";
import cases from "./kettlesong.json";

const W = { tex: "W", key: "kettlesong_W" };
const P = { tex: "P", key: "kettlesong_P", unit: "W" };
const F = { tex: "f", key: "kettlesong_f" };
const T = { tex: "T", key: "kettlesong_T", unit: "°C" };
const T_B = { tex: "T_b", key: "kettlesong_Tb", unit: "°C" };
const T_P = { tex: "T_p", key: "kettlesong_Tp", unit: "°C" };
const T_0 = { tex: "T_0", key: "kettlesong_T0", unit: "°C" };
const D = { tex: "D", key: "kettlesong_D", unit: "m" };
const RHO = { tex: String.raw`\rho`, key: "kettlesong_rho", unit: "kg/m³" };
const L = { tex: "L", key: "kettlesong_L", unit: "J/kg" };
const H = { tex: "h", key: "kettlesong_h", unit: "W/(m²·K)" };
const LIFE = { tex: "t", key: "kettlesong_t", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  loudest: {
    tex: String.raw`W \sim P\,f\,(T_b - T)^3`,
    symbols: [W, P, F, T_B, T],
  },
  starts: {
    tex: String.raw`\frac{P}{A} = C\,(T_p - T_0)^{4/3}`,
    symbols: [
      P,
      { tex: "A", key: "kettlesong_A", unit: "m²" },
      { tex: "C", key: "kettlesong_C", unit: "W/(m²·K^(4/3))" },
      T_P,
      T_0,
    ],
  },
  life: {
    tex: String.raw`t = \frac{\rho\,L\,D}{2\,h\,(T_b - T)}`,
    symbols: [LIFE, RHO, L, D, H, T_B, T],
  },
  quieter: {
    tex: String.raw`\begin{gathered} E \sim \int_0^t \ddot V^2\,\mathrm{d}t', \\[0.4em] \Delta = 10 \lg \frac{f_1 E_1}{f_2 E_2} \end{gathered}`,
    symbols: [
      { tex: "E", key: "kettlesong_E" },
      { tex: String.raw`\ddot V`, key: "kettlesong_V", unit: "m³/s²" },
      LIFE,
      { tex: "t'", key: "kettlesong_since", unit: "s" },
      { tex: String.raw`\Delta`, key: "kettlesong_drop", unit: "dB" },
      F,
    ],
  },
  crowd: {
    tex: String.raw`n = \frac{f\,P}{\rho\,L\,\pi D^3 / 6}`,
    symbols: [{ tex: "n", key: "kettlesong_n", unit: "1/s" }, F, P, RHO, L, D],
  },
  boil: {
    tex: String.raw`t_b = \frac{m\,c\,(T_b - T_1)}{P}`,
    symbols: [
      { tex: "t_b", key: "kettlesong_tb", unit: "s" },
      { tex: "m", key: "kettlesong_m", unit: "kg" },
      { tex: "c", key: "kettlesong_c", unit: "J/(kg·K)" },
      T_B,
      { tex: "T_1", key: "kettlesong_T1", unit: "°C" },
      P,
    ],
  },
});
