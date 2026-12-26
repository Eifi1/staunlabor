import { exhibitChecks } from "../check-types";
import cases from "./spraycan.json";

const L = { tex: "L", key: "spraycan_L", unit: "J/g" };
const HEAT = { tex: "c", key: "spraycan_c", unit: "J/(g·K)" };
const STEEL = { tex: String.raw`m_\mathrm{s}\,c_\mathrm{s}`, key: "spraycan_steel", unit: "J/K" };

export const CHECKS = exhibitChecks(cases, {
  boiling: {
    tex: String.raw`p(T_\mathrm{b}) = p_0 = 1.013\ \text{bar}`,
    symbols: [
      { tex: "p(T)", key: "spraycan_pT", unit: "bar" },
      { tex: String.raw`T_\mathrm{b}`, key: "spraycan_Tb", unit: "°C" },
      { tex: "p_0", key: "spraycan_p0", unit: "bar" },
    ],
  },
  pressure: {
    tex: String.raw`\begin{gathered} p(21.1\ \text{°C}) = 3.1\ \text{atm} \\ 1\ \text{atm} = 1.01325\ \text{bar} \end{gathered}`,
    symbols: [{ tex: "p(T)", key: "spraycan_pT", unit: "bar" }],
  },
  latent: {
    tex: String.raw`L = h_\mathrm{v} - h_\mathrm{l}`,
    symbols: [
      L,
      { tex: String.raw`h_\mathrm{v}`, key: "spraycan_hv", unit: "J/g" },
      { tex: String.raw`h_\mathrm{l}`, key: "spraycan_hl", unit: "J/g" },
    ],
  },
  cooling: {
    tex: String.raw`\begin{gathered} \Delta T = \frac{L\,\Delta m}{\left(M - \frac{\Delta m}{2}\right) c + m_\mathrm{s}\,c_\mathrm{s}} \\ \Delta m = 9.27\ \text{g} \\ M = 250\ \text{g} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta T`, key: "spraycan_dT", unit: "K" },
      L,
      { tex: String.raw`\Delta m`, key: "spraycan_dm", unit: "g" },
      { tex: "M", key: "spraycan_M", unit: "g" },
      HEAT,
      STEEL,
    ],
  },
  liquid: {
    tex: String.raw`\begin{gathered} \Delta m_\mathrm{v} = \Delta m\,\frac{\rho_\mathrm{v}}{\rho_\mathrm{l} - \rho_\mathrm{v}} \\ \Delta m = 9.99\ \text{g} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta m_\mathrm{v}`, key: "spraycan_dmv", unit: "g" },
      { tex: String.raw`\Delta m`, key: "spraycan_dm", unit: "g" },
      { tex: String.raw`\rho_\mathrm{v}`, key: "spraycan_rhov", unit: "g/L" },
      { tex: String.raw`\rho_\mathrm{l}`, key: "spraycan_rhol", unit: "g/L" },
    ],
  },
  warming: {
    tex: String.raw`\begin{gathered} t_{1/2} = \ln 2\;\frac{m\,c + m_\mathrm{s}\,c_\mathrm{s}}{K} \\ m = 209.6\ \text{g} \\ K = 0.4\ \text{W/K} \end{gathered}`,
    symbols: [
      { tex: String.raw`t_{1/2}`, key: "spraycan_half", unit: "s" },
      { tex: "m", key: "spraycan_m", unit: "g" },
      HEAT,
      STEEL,
      { tex: "K", key: "spraycan_K", unit: "W/K" },
    ],
  },
});
