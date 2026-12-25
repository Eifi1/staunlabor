import { exhibitChecks } from "../check-types";
import cases from "./bubbleraft.json";

const U = { tex: "u", key: "bubbleraft_u" };
const G = { tex: "G", key: "bubbleraft_G", unit: "Pa" };
const B = { tex: "b", key: "bubbleraft_b", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  slip: {
    tex: String.raw`u = 0 \ \to\ u = 1`,
    symbols: [U],
  },
  quarter: {
    tex: String.raw`\sin 2\pi u = 1`,
    symbols: [U],
  },
  spread: {
    tex: String.raw`\begin{gathered} w = 2\,\ell\,\ln\cot\frac{\pi}{20} \\ \ell = \sqrt{\frac{k}{2\pi}} \end{gathered}`,
    symbols: [
      { tex: "w", key: "bubbleraft_w" },
      { tex: String.raw`\ell`, key: "bubbleraft_ell" },
      { tex: "k", key: "bubbleraft_k" },
    ],
  },
  ideal: {
    tex: String.raw`\tau_{\mathrm{m}} = \frac{G}{2\pi}`,
    symbols: [{ tex: String.raw`\tau_{\mathrm{m}}`, key: "bubbleraft_taum", unit: "Pa" }, G],
  },
  hardened: {
    tex: String.raw`\tau = \alpha\,G\,b\,\sqrt{\rho}`,
    symbols: [
      { tex: String.raw`\tau`, key: "bubbleraft_tau", unit: "Pa" },
      { tex: String.raw`\alpha`, key: "bubbleraft_alpha" },
      G,
      B,
      { tex: String.raw`\rho`, key: "bubbleraft_rho", unit: "1/m²" },
    ],
  },
  bend: {
    tex: String.raw`r = \frac{1}{\rho\,b}`,
    symbols: [
      { tex: "r", key: "bubbleraft_r", unit: "m" },
      { tex: String.raw`\rho`, key: "bubbleraft_rho", unit: "1/m²" },
      B,
    ],
  },
});
