import { exhibitChecks } from "../check-types";
import cases from "./peltier.json";

const Z = { tex: "Z", key: "peltier_Z", unit: "1/K" };
const ALPHA = { tex: String.raw`\alpha`, key: "peltier_alpha", unit: "V/K" };
const R = { tex: "R", key: "peltier_R", unit: "Ω" };
const K = { tex: "K", key: "peltier_K", unit: "W/K" };
const T_C = { tex: "T_c", key: "peltier_Tc", unit: "K" };
const T_H = { tex: "T_h", key: "peltier_Th", unit: "K" };
const D_MAX = { tex: String.raw`\Delta T_{\max}`, key: "peltier_dTmax", unit: "K" };
const I = { tex: "I", key: "peltier_I", unit: "A" };
const Q = { tex: "q", key: "peltier_q", unit: "W" };

export const CHECKS = exhibitChecks(cases, {
  largest: {
    tex: String.raw`\begin{gathered} \Delta T_{\max} = \tfrac{1}{2}\,Z\,T_c^2, \\[0.4em] Z = \frac{\alpha^2}{R\,K} \end{gathered}`,
    symbols: [D_MAX, Z, T_C, ALPHA, R, K],
  },
  merit: {
    tex: String.raw`Z \cdot 300\ \text{K} = \frac{2\,\Delta T_{\max}}{T_c^2} \cdot 300\ \text{K}`,
    symbols: [Z, D_MAX, T_C],
  },
  curve: {
    tex: String.raw`\begin{gathered} q = \alpha\,I\,T_c - \tfrac{1}{2} I^2 R \\ {} - K\,(T_h - T_c) \end{gathered}`,
    symbols: [Q, ALPHA, I, T_C, R, K, T_H],
  },
  share: {
    tex: String.raw`g = \frac{q}{P} \cdot \frac{T_h - T_c}{T_c}`,
    symbols: [{ tex: "g", key: "peltier_g" }, Q, { tex: "P", key: "peltier_P", unit: "W" }, T_H, T_C],
  },
  loaded: {
    tex: String.raw`\frac{\alpha^2}{2R}\,T_c^2 + K\,T_c = K\,T_h + q`,
    symbols: [ALPHA, R, T_C, K, T_H, Q],
  },
  sink: {
    tex: String.raw`\begin{gathered} T_h = T_r + r\,(q + P), \\[0.4em] P = \alpha\,I\,(T_h - T_c) + I^2 R \end{gathered}`,
    symbols: [
      T_H,
      { tex: "T_r", key: "peltier_Tr", unit: "K" },
      { tex: "r", key: "peltier_r", unit: "K/W" },
      Q,
      { tex: "P", key: "peltier_P", unit: "W" },
      ALPHA,
      I,
      T_C,
      R,
    ],
  },
});
