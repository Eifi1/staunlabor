import { exhibitChecks } from "../check-types";
import cases from "./io.json";

const A = { tex: "a", key: "io_a", unit: "km" };
const E = { tex: "e", key: "io_e" };
const G = { tex: "G", key: "io_G", unit: "m³/(kg·s²)" };
const BIG_M = { tex: "M", key: "io_M", unit: "kg" };
const M = { tex: "m", key: "io_m", unit: "kg" };
const N = { tex: "n", key: "io_n", unit: "rad/s" };
const R = { tex: "R", key: "io_R", unit: "km" };
const LOSS = { tex: "k_2/Q", key: "io_loss" };
const P = { tex: "P", key: "io_P", unit: "W" };

export const CHECKS = exhibitChecks(cases, {
  lap: {
    tex: String.raw`T = 2\pi\sqrt{\frac{a^3}{G\,(M + m)}}`,
    symbols: [{ tex: "T", key: "io_T", unit: "s" }, A, G, BIG_M, M],
  },
  swing: {
    tex: String.raw`\Delta r = 2\,e\,a`,
    symbols: [{ tex: String.raw`\Delta r`, key: "io_dr", unit: "km" }, E, A],
  },
  measured: {
    tex: String.raw`P = \frac{21}{2}\,\frac{k_2}{Q}\,\frac{G M^2 R^5 n}{a^6}\,e^2`,
    symbols: [P, LOSS, G, BIG_M, R, N, A, E],
  },
  other_form: {
    tex: String.raw`P = \frac{21}{2}\,\frac{k_2}{Q}\,\frac{(n R)^5}{G}\,e^2`,
    symbols: [P, LOSS, N, R, G, E],
  },
  quarter: {
    tex: String.raw`\frac{h_\text{E}}{h_\text{Io}} = \left(\frac{a_\text{Io}}{a_\text{E}}\right)^{3}`,
    symbols: [
      { tex: String.raw`h_\text{E},\ h_\text{Io}`, key: "io_h_ratio", unit: "m" },
      { tex: String.raw`a_\text{Io},\ a_\text{E}`, key: "io_a_ratio", unit: "km" },
    ],
  },
  lasts: {
    tex: String.raw`\begin{aligned} \Delta E &= \frac{G M m}{2a}\left(\frac{1}{1 - e^2} - 1\right) \\ \tau &= \frac{2\,\Delta E}{P} \end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta E`, key: "io_dE", unit: "J" },
      { tex: String.raw`\tau`, key: "io_tau", unit: "s" },
      P,
      G,
      BIG_M,
      M,
      A,
      E,
    ],
  },
});
