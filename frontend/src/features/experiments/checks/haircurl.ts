import { exhibitChecks } from "../check-types";
import cases from "./haircurl.json";

const S = { tex: "S", key: "haircurl_S" };
const k = { tex: "k", key: "haircurl_k" };
const K = { tex: "K", key: "haircurl_K" };
const t = { tex: "t", key: "haircurl_t", unit: "s" };
const held = { tex: "t_A", key: "haircurl_tA", unit: "s" };
const tau = { tex: String.raw`\tau_r`, key: "haircurl_tau" };
const w = { tex: "w", key: "haircurl_w" };
const STIFF = String.raw`k = K\,e^{-\left(\ln(1 + t/t_A)/\tau_r\right)^{0.28}}`;
const LOST = String.raw`\begin{gathered} 1 - S = \frac{1}{k + 1} \\[4pt] ${STIFF} \end{gathered}`;

export const CHECKS = exhibitChecks(cases, {
  start: {
    tex: String.raw`S = \frac{K}{K + 1}, \qquad t \to 0`,
    symbols: [S, K, t],
  },
  years: { tex: LOST, symbols: [S, k, K, t, held, tau] },
  damp: {
    tex: String.raw`1 - S = 0.32 + 0.68\,\frac{w}{0.25}`,
    symbols: [S, w],
  },
  half: {
    tex: String.raw`\begin{gathered} S = \tfrac{1}{2} \ \Leftrightarrow\ k = 1 \\[4pt] ${STIFF} \end{gathered}`,
    symbols: [S, k, K, t, held, tau],
  },
  perm: {
    tex: String.raw`k\,(1 - S) = S - P`,
    symbols: [k, S, { tex: "P", key: "haircurl_P" }],
  },
  soft: {
    tex: String.raw`\frac{1}{T_g} = \frac{w}{T_W} + \frac{1 - w}{T_H}`,
    symbols: [
      { tex: "T_g", key: "haircurl_Tg", unit: "K" },
      w,
      { tex: "T_W", key: "haircurl_TW", unit: "K" },
      { tex: "T_H", key: "haircurl_TH", unit: "K" },
    ],
  },
});
