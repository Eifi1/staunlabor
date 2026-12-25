import { exhibitChecks } from "../check-types";
import cases from "./grover.json";

export const CHECKS = exhibitChecks(cases, {
  four: {
    tex: String.raw`\begin{aligned} \sin\theta &= \sqrt{\tfrac{1}{4}} = \tfrac{1}{2} \\ P_1 &= \sin^2(3\,\theta) = \sin^2 90^\circ = 1 \end{aligned}`,
    symbols: [
      { tex: "P_1", key: "grover_P" },
      { tex: String.raw`\theta`, key: "grover_theta", unit: "°" },
    ],
  },
  eight: {
    tex: String.raw`P_1 = \left(\frac{5}{4\sqrt{2}}\right)^2 = \frac{25}{32}`,
    symbols: [{ tex: "P_1", key: "grover_P" }],
  },
  blind: {
    tex: String.raw`K_1 = 1 - \frac{6}{8}\cdot\frac{5}{7} = \frac{13}{28}`,
    symbols: [{ tex: "K_1", key: "grover_K" }],
  },
  million: {
    tex: String.raw`r_1 \approx \frac{\pi}{4}\sqrt{2^{20}} = 804.2`,
    symbols: [{ tex: "r_1", key: "grover_r" }],
  },
  early: {
    tex: String.raw`\begin{aligned} \sin\theta &= \tfrac{1}{1024} \\ P_{596} &= \sin^2(1193\,\theta) = 0.8442 \end{aligned}`,
    symbols: [
      { tex: "P_{596}", key: "grover_P" },
      { tex: String.raw`\theta`, key: "grover_theta", unit: "°" },
    ],
  },
  late: {
    tex: String.raw`\begin{aligned} \sin\theta &= \tfrac{1}{1024} \\ P_{1448} &= \sin^2(2897\,\theta) = 0.0945 \end{aligned}`,
    symbols: [
      { tex: "P_{1448}", key: "grover_P" },
      { tex: String.raw`\theta`, key: "grover_theta", unit: "°" },
    ],
  },
});
