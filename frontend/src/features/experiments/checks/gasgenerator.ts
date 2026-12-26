import { exhibitChecks } from "../check-types";
import cases from "./gasgenerator.json";

const V = { tex: "V", key: "gasgenerator_V", unit: "L" };
const M = { tex: "m", key: "gasgenerator_m", unit: "g" };
const MOLAR = { tex: "M", key: "gasgenerator_M", unit: "g/mol" };
const R = { tex: "R", key: "gasgenerator_R", unit: "J/(mol·K)" };
const T = { tex: "T", key: "gasgenerator_T", unit: "K" };
const P0 = { tex: "p_0", key: "gasgenerator_p0", unit: "Pa" };

export const CHECKS = exhibitChecks(cases, {
  handful: {
    tex: String.raw`\begin{gathered} V = \frac{3}{2}\,\frac{m}{M}\,\frac{R\,T}{p_0} \\ m = 130\ \text{g} \\ T = 273.15\ \text{K} \end{gathered}`,
    symbols: [V, M, MOLAR, R, T, P0],
  },
  lab: {
    tex: String.raw`\begin{gathered} p = \frac{3}{2}\,\frac{m}{M}\,\frac{R\,T}{V_\mathrm{b}} \\ m = 173\ \text{g} \\ V_\mathrm{b} = 75\ \text{L} \end{gathered}`,
    symbols: [
      { tex: "p", key: "gasgenerator_p", unit: "atm" },
      M,
      MOLAR,
      R,
      T,
      { tex: String.raw`V_\mathrm{b}`, key: "gasgenerator_Vb", unit: "L" },
    ],
  },
  hot: {
    tex: String.raw`\begin{aligned} m &= m_0\,\frac{T_0}{T} \\ &= 130\ \text{g} \cdot \frac{273.15}{423.15} \end{aligned}`,
    symbols: [
      M,
      { tex: "m_0", key: "gasgenerator_m0", unit: "g" },
      { tex: "T_0", key: "gasgenerator_T0", unit: "K" },
      T,
    ],
  },
  today: {
    tex: String.raw`\begin{gathered} V = (3 + 2)\,\frac{m}{M}\,\frac{R\,T}{p_0} \\ m = 45\ \text{g} \\ M = 122.084\ \text{g/mol} \end{gathered}`,
    symbols: [V, M, MOLAR, R, T, P0],
  },
  tank: {
    tex: String.raw`\frac{p(20\ \text{ms})}{p(85\ \text{ms})} = \frac{12.9}{25.3}`,
    symbols: [{ tex: "p(t)", key: "gasgenerator_pt", unit: "N/cm²" }],
  },
  layers: {
    tex: String.raw`\begin{gathered} \sum_{k} \frac{3}{2}\,\pi\,d_k^{2}\,\Delta x = \frac{V_\mathrm{b}}{V}\,\frac{\pi d^3}{4} \\ t_\mathrm{v} = \frac{k\,\Delta x}{r} \end{gathered}`,
    symbols: [
      { tex: "k", key: "gasgenerator_k" },
      { tex: "d_k", key: "gasgenerator_dk", unit: "mm" },
      { tex: String.raw`\Delta x`, key: "gasgenerator_dx", unit: "mm" },
      { tex: String.raw`V_\mathrm{b}`, key: "gasgenerator_Vb", unit: "L" },
      V,
      { tex: "d", key: "gasgenerator_d", unit: "mm" },
      { tex: String.raw`t_\mathrm{v}`, key: "gasgenerator_tv", unit: "s" },
      { tex: "r", key: "gasgenerator_r", unit: "mm/s" },
    ],
  },
});
