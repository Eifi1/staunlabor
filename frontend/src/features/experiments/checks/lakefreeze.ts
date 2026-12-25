import { exhibitChecks } from "../check-types";
import cases from "./lakefreeze.json";

const T = { tex: "T_0", key: "lakefreeze_T0", unit: "°C" };
const PEAK = { tex: String.raw`T_\mathrm{m}`, key: "lakefreeze_Tm", unit: "°C" };
const AIR = { tex: String.raw`T_\mathrm{a}`, key: "lakefreeze_Ta", unit: "°C" };
const HEAT = [
  { tex: String.raw`\rho_\mathrm{w}`, key: "lakefreeze_rhow", unit: "kg/m³" },
  { tex: "c", key: "lakefreeze_c", unit: "J/(kg·K)" },
];
const DEPTH = { tex: "D", key: "lakefreeze_D", unit: "m" };
const STIR = { tex: "d", key: "lakefreeze_d", unit: "m" };
const LOSS = { tex: String.raw`\gamma`, key: "lakefreeze_gamma", unit: "W/(m²·K)" };
const TAU = { tex: String.raw`\tau`, key: "lakefreeze_tau", unit: "d" };
const FIRST = { tex: "t_1", key: "lakefreeze_t1", unit: "d" };
const FUSION = { tex: "L", key: "lakefreeze_L", unit: "J/kg" };

export const CHECKS = exhibitChecks(cases, {
  light: {
    tex: String.raw`\rho(0\ ^\circ\text{C}) = 0.99984283\ \text{g/mL}`,
    symbols: [{ tex: String.raw`\rho`, key: "lakefreeze_rho", unit: "kg/m³" }],
  },
  peak: {
    tex: String.raw`\begin{aligned} t &= \tau\,\ln\frac{T_0 - T_\mathrm{a}}{T_\mathrm{m} - T_\mathrm{a}} \\ \tau &= \frac{\rho_\mathrm{w}\,c\,D}{\gamma} = 12.11\ \text{d} \end{aligned}`,
    symbols: [{ tex: "t", key: "lakefreeze_t", unit: "d" }, TAU, T, PEAK, AIR, ...HEAT, DEPTH, LOSS],
  },
  plain: {
    tex: String.raw`\begin{aligned} t_1 &= \tau\,\ln\frac{T_0 - T_\mathrm{a}}{0 - T_\mathrm{a}} \\ &= 12.11\ \text{d}\cdot\ln 2 \end{aligned}`,
    symbols: [FIRST, TAU, T, AIR],
  },
  first: {
    tex: String.raw`\begin{aligned} t_1 &= \frac{\rho_\mathrm{w}\,c}{\gamma}\left(D\,\ln\frac{T_0 - T_\mathrm{a}}{T_\mathrm{m} - T_\mathrm{a}}\right. \\ &\qquad \left. +\, d\,\ln\frac{T_\mathrm{m} - T_\mathrm{a}}{0 - T_\mathrm{a}}\right) \end{aligned}`,
    symbols: [FIRST, ...HEAT, LOSS, DEPTH, STIR, T, PEAK, AIR],
  },
  floating: {
    tex: String.raw`\begin{aligned} h &= \sqrt{\left(\frac{k}{\gamma}\right)^2 + \frac{2k\,\theta}{\rho_\mathrm{i}\,L}} - \frac{k}{\gamma} \\ \theta &= (0 - T_\mathrm{a})\,(100\ \text{d} - t_1) \end{aligned}`,
    symbols: [
      { tex: "h", key: "lakefreeze_h", unit: "m" },
      { tex: "k", key: "lakefreeze_k", unit: "W/(m·K)" },
      LOSS,
      { tex: String.raw`\theta`, key: "lakefreeze_theta", unit: "K·s" },
      { tex: String.raw`\rho_\mathrm{i}`, key: "lakefreeze_rhoi", unit: "kg/m³" },
      FUSION,
      AIR,
      FIRST,
    ],
  },
  solid: {
    tex: String.raw`\begin{aligned} t_3 = t_1 &+ \frac{\rho_\mathrm{w}\,c\,(D - d)\,T_\mathrm{m}}{\gamma\,(0 - T_\mathrm{a})} \\ &+ \frac{\rho_\mathrm{w}\,L\,D}{\gamma\,(0 - T_\mathrm{a})} \end{aligned}`,
    symbols: [{ tex: "t_3", key: "lakefreeze_t3", unit: "d" }, FIRST, ...HEAT, DEPTH, STIR, PEAK, FUSION, LOSS, AIR],
  },
});
