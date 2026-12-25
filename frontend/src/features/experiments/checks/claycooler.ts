import { exhibitChecks } from "../check-types";
import cases from "./claycooler.json";

const AIR = [
  { tex: String.raw`\varphi`, key: "claycooler_phi" },
  { tex: "T", key: "claycooler_T", unit: "°C" },
];
/** What the settled pot's balance is written with, for a square metre. */
const BALANCE = {
  tex: String.raw`\begin{aligned} &L\,h_m\big(\rho_s(T_p) - \varphi\,\rho_s(T)\big) \\ &\quad = h\,(T - T_p) \\ &\qquad + \varepsilon\sigma\,(T^4 - T_p^4) \end{aligned}`,
  symbols: [
    { tex: "L", key: "claycooler_L", unit: "J/kg" },
    { tex: "h_m", key: "claycooler_hm", unit: "m/s" },
    { tex: String.raw`\rho_s`, key: "claycooler_rhos", unit: "kg/m³" },
    { tex: "T_p", key: "claycooler_Tp", unit: "°C" },
    ...AIR,
    { tex: "h", key: "claycooler_h", unit: "W/(m²·K)" },
    { tex: String.raw`\varepsilon`, key: "claycooler_eps" },
    { tex: String.raw`\sigma`, key: "claycooler_sigma", unit: "W/(m²·K⁴)" },
  ],
};
const LOSS = {
  tex: String.raw`\dot m = h_m A\,\big(\rho_s(T_p) - \varphi\,\rho_s(T)\big)`,
  symbols: [
    { tex: String.raw`\dot m`, key: "claycooler_mdot", unit: "kg/s" },
    { tex: "h_m", key: "claycooler_hm", unit: "m/s" },
    { tex: "A", key: "claycooler_A", unit: "m²" },
    { tex: String.raw`\rho_s`, key: "claycooler_rhos", unit: "kg/m³" },
    { tex: "T_p", key: "claycooler_Tp", unit: "°C" },
    ...AIR,
  ],
};

export const CHECKS = exhibitChecks(cases, {
  wet: {
    tex: String.raw`\begin{aligned} &r\big(\varphi\,p_{\text{sat}}(T)\big) \\ &\quad = r\big(p_{\text{sat}}(T_w)\big) - \beta\,(T - T_w) \end{aligned}`,
    symbols: [
      { tex: "r", key: "claycooler_r", unit: "g/kg" },
      { tex: String.raw`p_{\text{sat}}`, key: "claycooler_psat", unit: "kPa" },
      ...AIR,
      { tex: "T_w", key: "claycooler_Tw", unit: "°C" },
      { tex: String.raw`\beta`, key: "claycooler_beta", unit: "g/(kg·K)" },
    ],
  },
  kharkiv: BALANCE,
  water: LOSS,
  pot: BALANCE,
  litres: LOSS,
  store: {
    tex: String.raw`C = \sum_i \rho_i\,c_i\,V_i`,
    symbols: [
      { tex: "C", key: "claycooler_C", unit: "J/K" },
      { tex: String.raw`\rho_i`, key: "claycooler_rhoi", unit: "kg/m³" },
      { tex: "c_i", key: "claycooler_ci", unit: "J/(kg·K)" },
      { tex: "V_i", key: "claycooler_Vi", unit: "m³" },
    ],
  },
});
