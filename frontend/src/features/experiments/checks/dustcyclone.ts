import { exhibitChecks } from "../check-types";
import cases from "./dustcyclone.json";

const CUT = { tex: "d_{50}", key: "dustcyclone_d50", unit: "m" };
const ETA = { tex: String.raw`\eta`, key: "dustcyclone_eta", unit: "Pa·s" };
const D = { tex: "D", key: "dustcyclone_D", unit: "m" };
const Q = { tex: "Q", key: "dustcyclone_Q", unit: "m³/s" };
const DUST = { tex: String.raw`\varrho_\mathrm{s}`, key: "dustcyclone_rhos", unit: "kg/m³" };
const AIR = { tex: String.raw`\varrho`, key: "dustcyclone_rho", unit: "kg/m³" };
const V = { tex: "v", key: "dustcyclone_v", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  cut: {
    tex: String.raw`\begin{gathered} d_{50} = \sqrt{\frac{3\,\eta\,D^3}{128\pi\,Q\,(\varrho_\mathrm{s} - \varrho)}} \\ D = 0.45\ \text{m} \\ Q = 0.55\ \text{m}^3/\text{s} \\ \varrho_\mathrm{s} = 730\ \text{kg}/\text{m}^3 \end{gathered}`,
    symbols: [CUT, ETA, D, Q, DUST, AIR],
  },
  share: {
    tex: String.raw`\begin{gathered} A = \frac{1}{1 + (d_{50}/d)^2} \\ d = 10\ \text{µm} \end{gathered}`,
    symbols: [{ tex: "A", key: "dustcyclone_A" }, CUT, { tex: "d", key: "dustcyclone_d", unit: "m" }],
  },
  four: {
    tex: String.raw`\begin{gathered} \frac{P_4}{P_1} = \frac{9.649\ \text{kW}}{24.314\ \text{kW}} \\ D_4 = 7.782\ \text{cm} \\ D_1 = 12.352\ \text{cm} \end{gathered}`,
    symbols: [
      { tex: "P_4,\\ P_1", key: "dustcyclone_P", unit: "W" },
      { tex: "D_4,\\ D_1", key: "dustcyclone_D41", unit: "m" },
    ],
  },
  pressure: {
    tex: String.raw`\frac{\Delta p}{\varrho v^2/2} = 7.6`,
    symbols: [{ tex: String.raw`\Delta p`, key: "dustcyclone_dp", unit: "Pa" }, AIR, V],
  },
  walk: {
    tex: String.raw`\begin{gathered} \ddot r = \left(1 - \frac{\varrho}{\varrho_\mathrm{s}}\right)\frac{v^2}{r} - \frac{\dot r}{\tau} \\ \tau = \frac{\varrho_\mathrm{s}\,d^2}{18\,\eta} \end{gathered}`,
    symbols: [
      { tex: "r", key: "dustcyclone_r", unit: "m" },
      V,
      { tex: String.raw`\tau`, key: "dustcyclone_tau", unit: "s" },
      { tex: "d", key: "dustcyclone_d", unit: "m" },
      DUST,
      AIR,
      ETA,
    ],
  },
  newer: {
    tex: String.raw`\begin{gathered} d_{50} = \sqrt{\frac{9\,\eta\,Q}{\pi\,\varrho_\mathrm{s}\,z\,v_\mathrm{m}^2}} \\ v_\mathrm{m} = 1.81\,v \\ z = 3.15\,D \end{gathered}`,
    symbols: [
      CUT,
      ETA,
      Q,
      DUST,
      { tex: "z", key: "dustcyclone_z", unit: "m" },
      { tex: String.raw`v_\mathrm{m}`, key: "dustcyclone_vm", unit: "m/s" },
      V,
      D,
    ],
  },
});
