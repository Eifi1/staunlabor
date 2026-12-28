import { exhibitChecks } from "../check-types";
import cases from "./zipper.json";

const S = { tex: "S", key: "zipper_S", unit: "N" };
const alpha = { tex: String.raw`\alpha`, key: "zipper_alpha", unit: "°" };
const mu = { tex: String.raw`\mu`, key: "zipper_mu" };

export const CHECKS = exhibitChecks(cases, {
  pitch: {
    tex: String.raw`P = \frac{25.4\ \text{mm}}{n}, \quad n = 10`,
    symbols: [
      { tex: "P", key: "zipper_P", unit: "mm" },
      { tex: "n", key: "zipper_n" },
    ],
  },
  holds: {
    tex: String.raw`\begin{aligned} F_q &= 130\ \text{lbf} \\ &= 130 \cdot 4.448\ \text{N} \end{aligned}`,
    symbols: [{ tex: "F_q", key: "zipper_Fq", unit: "N" }],
  },
  runs: {
    tex: String.raw`\begin{aligned} F_z &= 2\ \text{lbf} \\ &= 2 \cdot 4.448\ \text{N} \end{aligned}`,
    symbols: [{ tex: "F_z", key: "zipper_Fz", unit: "N" }],
  },
  bend: {
    tex: String.raw`\begin{aligned} \theta &= \frac{2t + h - P}{w} \\ R &= \frac{P}{\theta} \end{aligned}`,
    symbols: [
      { tex: "R", key: "zipper_R", unit: "mm" },
      { tex: String.raw`\theta`, key: "zipper_theta", unit: "rad" },
      { tex: "P", key: "zipper_P", unit: "mm" },
      { tex: "t", key: "zipper_t", unit: "mm" },
      { tex: "h", key: "zipper_h", unit: "mm" },
      { tex: "w", key: "zipper_w", unit: "mm" },
    ],
  },
  close: {
    tex: String.raw`\begin{aligned} N &= \frac{S}{\cos\alpha - \mu\sin\alpha} \\ F &= 2N\,(\sin\alpha + \mu\cos\alpha) \end{aligned}`,
    symbols: [{ tex: "F", key: "zipper_F", unit: "N" }, { tex: "N", key: "zipper_N", unit: "N" }, S, alpha, mu],
  },
  drift: {
    tex: String.raw`\begin{aligned} N &= \frac{S}{\cos\alpha + \mu\sin\alpha} \\ F' &= 2N\,(\sin\alpha - \mu\cos\alpha) \end{aligned}`,
    symbols: [{ tex: "F'", key: "zipper_Fopen", unit: "N" }, { tex: "N", key: "zipper_N", unit: "N" }, S, alpha, mu],
  },
});
