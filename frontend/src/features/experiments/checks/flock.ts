import { exhibitChecks } from "../check-types";
import cases from "./flock.json";

export const CHECKS = exhibitChecks(cases, {
  ceiling: {
    tex: String.raw`\begin{gathered} \varphi = \frac{\sin a}{a} \\ = \frac{\sin(\pi/3)}{\pi/3} \end{gathered}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "flock_phi" },
      { tex: "a", key: "flock_a", unit: "rad" },
    ],
  },
  chance: {
    tex: String.raw`\begin{gathered} \varphi = \frac{1}{N}\sqrt{\frac{N}{2}}\,\sqrt{\frac{\pi}{2}} \\ = \sqrt{\frac{\pi}{4 \cdot 400}} \end{gathered}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "flock_phi" },
      { tex: "N", key: "flock_N" },
    ],
  },
  calm: {
    tex: String.raw`\eta = 2a = 2 \cdot \tfrac{\pi}{6} = 1.05 \;\Rightarrow\; v_a \approx 0.91`,
    symbols: [
      { tex: String.raw`\eta`, key: "flock_eta", unit: "rad" },
      { tex: "a", key: "flock_a", unit: "rad" },
      { tex: "v_a", key: "flock_va" },
    ],
  },
  loud: {
    tex: String.raw`\eta = 2a = 2 \cdot \tfrac{\pi}{3} = 2.09 \;\Rightarrow\; v_a \approx 0.69`,
    symbols: [
      { tex: String.raw`\eta`, key: "flock_eta", unit: "rad" },
      { tex: "a", key: "flock_a", unit: "rad" },
      { tex: "v_a", key: "flock_va" },
    ],
  },
  seen: {
    tex: String.raw`n = (N - 1)\,\frac{\pi\,r^2}{L^2} = 399 \cdot \frac{\pi \cdot 2^2}{20^2}`,
    symbols: [
      { tex: "n", key: "flock_n" },
      { tex: "N", key: "flock_N" },
      { tex: "r", key: "flock_r" },
      { tex: "L", key: "flock_L" },
    ],
  },
  apart: {
    tex: String.raw`\frac{\varphi(d = 2)}{\varphi(d = \tfrac12)} = 1`,
    symbols: [
      { tex: String.raw`\varphi`, key: "flock_phi" },
      { tex: "d", key: "flock_d" },
    ],
  },
});
