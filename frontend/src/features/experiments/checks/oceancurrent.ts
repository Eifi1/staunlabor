import { exhibitChecks } from "../check-types";
import cases from "./oceancurrent.json";

const K = { tex: "k", key: "oceancurrent_k", unit: "m³/s" };
const ALPHA = { tex: String.raw`\alpha`, key: "oceancurrent_alpha", unit: "1/°C" };
const BETA = { tex: String.raw`\beta`, key: "oceancurrent_beta", unit: "1/(g/kg)" };
const D_T = { tex: String.raw`\Delta T`, key: "oceancurrent_dt", unit: "°C" };
const D_S = { tex: String.raw`\Delta S`, key: "oceancurrent_ds", unit: "g/kg" };
const S_0 = { tex: "S_0", key: "oceancurrent_s0", unit: "g/kg" };
const F = { tex: "F", key: "oceancurrent_f", unit: "m³/s" };
const F_MAX = { tex: String.raw`F_{\text{max}}`, key: "oceancurrent_fmax", unit: "m³/s" };
const D = { tex: "d", key: "oceancurrent_d", unit: "m³/s" };
const Q = { tex: "q", key: "oceancurrent_q", unit: "m³/s" };

export const CHECKS = exhibitChecks(cases, {
  running: {
    tex: String.raw`\begin{aligned} q = {}& \tfrac12\,k\alpha\Delta T \\ & + \sqrt{\tfrac14 (k\alpha\Delta T)^2 - k\beta S_0 F} \end{aligned}`,
    symbols: [Q, K, ALPHA, D_T, BETA, S_0, F],
  },
  stops: {
    tex: String.raw`F_{\text{max}} = \frac{k\,\alpha^2\,\Delta T^2}{4\,\beta\,S_0}`,
    symbols: [F_MAX, K, ALPHA, D_T, BETA, S_0],
  },
  half: {
    tex: String.raw`q_{\text{min}} = \tfrac12\,k\,\alpha\,\Delta T`,
    symbols: [{ tex: String.raw`q_{\text{min}}`, key: "oceancurrent_qmin", unit: "m³/s" }, K, ALPHA, D_T],
  },
  reversed: {
    tex: String.raw`\begin{gathered} X = -\alpha\,\Delta T \\ Y = \tfrac12 X - \tfrac12\sqrt{X^2 + 4\,\beta S_0 F/k} \\ q = k\,(Y - X) \end{gathered}`,
    symbols: [{ tex: "X", key: "oceancurrent_x" }, { tex: "Y", key: "oceancurrent_y" }, Q, K, ALPHA, D_T, BETA, S_0, F],
  },
  stops_mixed: {
    tex: String.raw`\begin{gathered} F_{\text{max}} = \max_{\Delta S}\,\frac{(q + d)\,\Delta S}{S_0} \\ q = k\,(\alpha\Delta T - \beta\Delta S) \geq 0 \end{gathered}`,
    symbols: [F_MAX, Q, D, D_S, S_0, K, ALPHA, D_T, BETA],
  },
  restarts: {
    tex: String.raw`F_{\text{min}} = \frac{d\,\Delta S}{S_0}, \quad \Delta S = \frac{\alpha\,\Delta T}{\beta}`,
    symbols: [
      { tex: String.raw`F_{\text{min}}`, key: "oceancurrent_fmin", unit: "m³/s" },
      D,
      D_S,
      S_0,
      ALPHA,
      D_T,
      BETA,
    ],
  },
});
