import { exhibitChecks } from "../check-types";
import cases from "./icecream.json";

const water = { tex: "W", key: "icecream_W", unit: "g" };
const lowering = [
  { tex: "T", key: "icecream_T", unit: "°C" },
  { tex: String.raw`\Delta T_S`, key: "icecream_dTS", unit: "K" },
  { tex: "z", key: "icecream_z", unit: "g" },
  water,
  { tex: "M", key: "icecream_M", unit: "g" },
];
const size = { tex: "D", key: "icecream_D", unit: "µm" };

export const CHECKS = exhibitChecks(cases, {
  start: {
    tex: String.raw`T = -\Delta T_S\!\left(\tfrac{100\,z}{W}\right) - \frac{2.37\,M}{W}`,
    symbols: lowering,
  },
  curve: {
    tex: String.raw`\begin{aligned} T &= -\Delta T_S\!\left(\tfrac{100\,z}{W}\right) - \frac{2.37\,M}{W} \\ W &= (1 - f)\,W_0 \end{aligned}`,
    symbols: [...lowering, { tex: "f", key: "icecream_f" }, { tex: "W_0", key: "icecream_W0", unit: "g" }],
  },
  litre: {
    tex: String.raw`\rho = \frac{\rho_M}{1 + a}`,
    symbols: [
      { tex: String.raw`\rho`, key: "icecream_rho", unit: "g/L" },
      { tex: String.raw`\rho_M`, key: "icecream_rhoM", unit: "g/L" },
      { tex: "a", key: "icecream_a" },
    ],
  },
  number: {
    tex: String.raw`N = \frac{6\,m}{\pi\,\rho_E\,D^3}`,
    symbols: [
      { tex: "N", key: "icecream_N", unit: "1/g" },
      { tex: "m", key: "icecream_m", unit: "g/g" },
      { tex: String.raw`\rho_E`, key: "icecream_rhoE", unit: "g/µm³" },
      size,
    ],
  },
  weeks: {
    tex: String.raw`D^3 = D_0^3 + q\,t`,
    symbols: [
      size,
      { tex: "D_0", key: "icecream_D0", unit: "µm" },
      { tex: "q", key: "icecream_q", unit: "µm³/d" },
      { tex: "t", key: "icecream_t", unit: "d" },
    ],
  },
  air: {
    tex: String.raw`\begin{aligned} L &= 1 - \frac{V_E + V_R}{(1 + a)\,V_M} \end{aligned}`,
    symbols: [
      { tex: "L", key: "icecream_L" },
      { tex: "V_E", key: "icecream_VE", unit: "mL" },
      { tex: "V_R", key: "icecream_VR", unit: "mL" },
      { tex: "a", key: "icecream_a" },
      { tex: "V_M", key: "icecream_VM", unit: "mL" },
    ],
  },
});
