import { exhibitChecks } from "../check-types";
import cases from "./stutterbrake.json";

export const CHECKS = exhibitChecks(cases, {
  cycle: {
    tex: String.raw`f = \frac{n - 1}{t_n - t_1}`,
    symbols: [
      { tex: "f", key: "stutterbrake_f", unit: "1/s" },
      { tex: "n", key: "stutterbrake_n" },
      { tex: "t_1", key: "stutterbrake_t1", unit: "s" },
      { tex: "t_n", key: "stutterbrake_tn", unit: "s" },
    ],
  },
  skid: {
    tex: String.raw`s = \frac{v^2}{2\,\mu\,g}`,
    symbols: [
      { tex: "s", key: "stutterbrake_s", unit: "m" },
      { tex: "v", key: "stutterbrake_v", unit: "m/s" },
      { tex: String.raw`\mu`, key: "stutterbrake_mu" },
      { tex: "g", key: "stutterbrake_g", unit: "m/s²" },
    ],
  },
  gravel: {
    tex: String.raw`p = 100 \cdot \Bigl(\frac{s_A}{s_B} - 1\Bigr)`,
    symbols: [
      { tex: "p", key: "stutterbrake_p", unit: "%" },
      { tex: "s_A", key: "stutterbrake_sA", unit: "m" },
      { tex: "s_B", key: "stutterbrake_sB", unit: "m" },
    ],
  },
  hold: {
    tex: String.raw`M = D\,r\,m\,g`,
    symbols: [
      { tex: "M", key: "stutterbrake_M", unit: "N·m" },
      { tex: "D", key: "stutterbrake_D" },
      { tex: "r", key: "stutterbrake_r", unit: "m" },
      { tex: "m", key: "stutterbrake_m", unit: "kg" },
      { tex: "g", key: "stutterbrake_g", unit: "m/s²" },
    ],
  },
  side: {
    tex: String.raw`\begin{gathered} \mu_S = \mu\,\frac{u\sin\alpha}{s} \\ s = \sqrt{1 + u^2 - 2u\cos\alpha} \end{gathered}`,
    symbols: [
      { tex: String.raw`\mu_S`, key: "stutterbrake_muS" },
      { tex: String.raw`\mu`, key: "stutterbrake_mu" },
      { tex: "u", key: "stutterbrake_u" },
      { tex: String.raw`\alpha`, key: "stutterbrake_alpha", unit: "rad" },
      { tex: "s", key: "stutterbrake_slip" },
    ],
  },
  locked: {
    tex: String.raw`\begin{gathered} u = 0 \;\Rightarrow\; s_S = u\sin\alpha = 0 \\ \Rightarrow\; \mu_S = 0 \end{gathered}`,
    symbols: [
      { tex: "u", key: "stutterbrake_u" },
      { tex: "s_S", key: "stutterbrake_sS" },
      { tex: String.raw`\alpha`, key: "stutterbrake_alpha", unit: "rad" },
      { tex: String.raw`\mu_S`, key: "stutterbrake_muS" },
    ],
  },
});
