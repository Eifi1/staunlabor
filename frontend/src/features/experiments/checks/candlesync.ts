import { exhibitChecks } from "../check-types";
import cases from "./candlesync.json";

const N = { tex: "N", key: "candlesync_N" };
const PHI = { tex: String.raw`\varphi`, key: "candlesync_phi", unit: "%" };
const X = { tex: "x", key: "candlesync_x", unit: "cm" };

export const CHECKS = exhibitChecks(cases, {
  least: { tex: String.raw`N_{\min} = 3`, symbols: [{ tex: String.raw`N_{\min}`, key: "candlesync_Nmin" }] },
  three: {
    tex: String.raw`\begin{gathered} f = 10.19 \pm 0.29\ \text{Hz} \\ N = 3 \end{gathered}`,
    symbols: [{ tex: "f", key: "candlesync_f", unit: "Hz" }, N],
  },
  still: {
    tex: String.raw`\begin{gathered} u = \frac{a_u\,e(u)}{1 + a_v\,e(u)} \\ e(u) = \exp\frac{c\,u}{c + u} \\ \frac{T}{T_0} = 1 + \frac{u}{c} \end{gathered}`,
    symbols: [
      { tex: "u", key: "candlesync_u" },
      { tex: "a_u", key: "candlesync_au" },
      { tex: "a_v", key: "candlesync_av" },
      { tex: "c", key: "candlesync_c" },
      { tex: "T", key: "candlesync_T", unit: "K" },
      { tex: "T_0", key: "candlesync_T0", unit: "K" },
    ],
  },
  together: {
    tex: String.raw`\begin{gathered} \varphi = \tfrac{0^\circ}{360^\circ} = 0 \\ x = 2.2\ \text{cm} \end{gathered}`,
    symbols: [PHI, X],
  },
  in_turn: {
    tex: String.raw`\begin{gathered} \varphi = \tfrac{180^\circ}{360^\circ} = 50\,\% \\ x = 4\ \text{cm} \end{gathered}`,
    symbols: [PHI, X],
  },
  leap: {
    tex: String.raw`3\ \text{cm} < x^* < 4\ \text{cm}`,
    symbols: [{ tex: "x^*", key: "candlesync_xstar", unit: "cm" }],
  },
});
