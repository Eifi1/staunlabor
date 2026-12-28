import { exhibitChecks } from "../check-types";
import cases from "./cutdiamond.json";

const n = { tex: "n", key: "cutdiamond_n" };
const alpha = { tex: String.raw`\alpha`, key: "cutdiamond_alpha", unit: "°" };
const critical = { tex: String.raw`\theta_c`, key: "cutdiamond_critical", unit: "°" };
const out = { tex: String.raw`\theta_a`, key: "cutdiamond_out", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  critical: {
    tex: String.raw`\theta_c = \arcsin\frac{1}{n}`,
    symbols: [critical, n],
  },
  height: {
    tex: String.raw`\begin{aligned} h &= \tfrac{1}{2}\,(1 - t)\,\tan\beta \\ &\quad + \tfrac{1}{2}\,\tan\alpha \end{aligned}`,
    symbols: [
      { tex: "h", key: "cutdiamond_h" },
      { tex: "t", key: "cutdiamond_t" },
      { tex: String.raw`\beta`, key: "cutdiamond_beta", unit: "°" },
      alpha,
    ],
  },
  second: {
    tex: String.raw`\theta_2 = 180^\circ - 3\,\alpha`,
    symbols: [{ tex: String.raw`\theta_2`, key: "cutdiamond_second", unit: "°" }, alpha],
  },
  leaving: {
    tex: String.raw`\sin\theta_a = n\,\sin(180^\circ - 4\,\alpha)`,
    symbols: [out, n, alpha],
  },
  leak: {
    tex: String.raw`\theta_1 = \alpha - \arcsin\frac{\sin\varphi}{n}`,
    symbols: [
      { tex: String.raw`\theta_1`, key: "cutdiamond_first", unit: "°" },
      alpha,
      { tex: String.raw`\varphi`, key: "cutdiamond_phi", unit: "°" },
      n,
    ],
  },
  spread: {
    tex: String.raw`\begin{aligned} \Delta &= \arcsin(n_v \sin 17^\circ) \\ &\quad - \arcsin(n_r \sin 17^\circ) \end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "cutdiamond_delta", unit: "°" },
      { tex: "n_v", key: "cutdiamond_nv" },
      { tex: "n_r", key: "cutdiamond_nr" },
    ],
  },
});
