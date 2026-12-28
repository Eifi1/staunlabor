import { exhibitChecks } from "../check-types";
import cases from "./triplepoint.json";

const PRESSURE = { tex: String.raw`p_\mathrm{e}`, key: "triplepoint_pe" };
const KELVIN = { tex: "T", key: "triplepoint_T", unit: "K" };
const EVAPORATES = { tex: String.raw`L_\mathrm{v}`, key: "triplepoint_Lv", unit: "J/g" };
const DENSITY = { tex: String.raw`\rho`, key: "triplepoint_rho", unit: "g/L" };
const PUMP = { tex: "S", key: "triplepoint_S", unit: "L/s" };

export const CHECKS = exhibitChecks(cases, {
  triple: {
    tex: String.raw`p_\mathrm{e}(273.16\ \text{K}) = 6.11657\ \text{mbar}`,
    symbols: [{ ...PRESSURE, unit: "mbar" }],
  },
  boils: {
    tex: String.raw`p_\mathrm{e}(293.15\ \text{K}) = 23.36\ \text{mbar}`,
    symbols: [{ ...PRESSURE, unit: "mbar" }],
  },
  ice: {
    tex: String.raw`\begin{gathered}\ln p_\mathrm{e} = \frac{A}{T} + B + C\,T \\ {} + D\,T^2 + E\,\ln T \\ A = -5504.4088 \\ B = -3.5704628 \\ C = -0.017337458 \\ D = 6.5204209 \cdot 10^{-6} \\ E = 6.1295027\end{gathered}`,
    symbols: [{ ...PRESSURE, unit: "Pa" }, KELVIN, { tex: String.raw`A \ldots E`, key: "triplepoint_AE" }],
  },
  vapour: {
    tex: String.raw`\begin{gathered}\dot m = S\,\rho \\ S = 1\ \text{L/s} \\ \rho = 0.004855\ \text{g/L}\end{gathered}`,
    symbols: [{ tex: String.raw`\dot m`, key: "triplepoint_mdot", unit: "g/s" }, PUMP, DENSITY],
  },
  left: {
    tex: String.raw`\begin{gathered}\frac{m}{m_0} = \left(\frac{L_\mathrm{v}}{L_\mathrm{v} + b\,c\,\Delta T}\right)^{1/b} \\ {} \cdot \frac{L_\mathrm{v}}{L_\mathrm{v} + L_\mathrm{f}} \\ b = \frac{c_\mathrm{v}}{c} - 1\end{gathered}`,
    symbols: [
      { tex: String.raw`m,\ m_0`, key: "triplepoint_m", unit: "g" },
      EVAPORATES,
      { tex: String.raw`L_\mathrm{f}`, key: "triplepoint_Lf", unit: "J/g" },
      { tex: String.raw`c,\ c_\mathrm{v}`, key: "triplepoint_c", unit: "J/(g·K)" },
      { tex: String.raw`\Delta T`, key: "triplepoint_dT", unit: "K" },
      { tex: "b", key: "triplepoint_b" },
    ],
  },
  limit: {
    tex: String.raw`\begin{gathered}k = \frac{S\,\rho\,L_\mathrm{v}}{T_\mathrm{r} - T_\mathrm{t}} \\ T_\mathrm{r} - T_\mathrm{t} = 19.99\ \text{K}\end{gathered}`,
    symbols: [
      { tex: "k", key: "triplepoint_k", unit: "W/K" },
      PUMP,
      DENSITY,
      EVAPORATES,
      { tex: String.raw`T_\mathrm{r},\ T_\mathrm{t}`, key: "triplepoint_TrTt", unit: "K" },
    ],
  },
});
