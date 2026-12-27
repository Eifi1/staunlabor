import { exhibitChecks } from "../check-types";
import cases from "./watchbalance.json";

const INERTIA = { tex: "I", key: "watchbalance_I", unit: "kg·m²" };
const RATE = { tex: "M", key: "watchbalance_M", unit: "s" };
const FREQUENCY = { tex: "f", key: "watchbalance_f", unit: "Hz" };
const SWING = { tex: "A", key: "watchbalance_A", unit: "rad" };
const BESSEL = { tex: "J_1", key: "watchbalance_J1" };

export const CHECKS = exhibitChecks(cases, {
  spring: {
    tex: String.raw`\begin{gathered} \kappa = 4\pi^2 f^2 I, \\[0.4em] I = 1.5\cdot 10^{-9}\ \text{kg·m}^2, \\ f = 4\ \text{Hz} \end{gathered}`,
    symbols: [{ tex: String.raw`\kappa`, key: "watchbalance_kappa", unit: "N·m" }, FREQUENCY, INERTIA],
  },
  spot: {
    tex: String.raw`\begin{gathered} M = \frac{86\,400\ \text{s}\cdot g\,b}{I\,(2\pi f)^2}\,\frac{J_1(A)}{A}, \\[0.4em] b = 5.4\cdot 10^{-11}\ \text{kg·m}, \\ A = \pi, \quad J_1(\pi) = 0.28461534 \end{gathered}`,
    symbols: [
      RATE,
      { tex: "g", key: "watchbalance_g", unit: "m/s²" },
      { tex: "b", key: "watchbalance_b", unit: "kg·m" },
      INERTIA,
      FREQUENCY,
      SWING,
      BESSEL,
    ],
  },
  still: {
    tex: String.raw`J_1(A) = 0, \qquad A \approx 220^\circ`,
    symbols: [BESSEL, SWING],
  },
  steel: {
    tex: String.raw`\begin{gathered} M = -\tfrac{1}{2}\, 86\,400\ \text{s} \\ {} \cdot (2\alpha_m - 3\alpha_s - e), \\[0.4em] \alpha_m = 17\cdot 10^{-6}, \\ \alpha_s = 10.8\cdot 10^{-6}, \\ e = -200\cdot 10^{-6} \end{gathered}`,
    symbols: [
      RATE,
      { tex: String.raw`\alpha_m`, key: "watchbalance_am", unit: "1/°C" },
      { tex: String.raw`\alpha_s`, key: "watchbalance_as", unit: "1/°C" },
      { tex: "e", key: "watchbalance_e", unit: "1/°C" },
    ],
  },
  berthoud: {
    tex: String.raw`M = -\frac{393\ \text{s}}{60/1.8}`,
    symbols: [RATE],
  },
  alloy: {
    tex: String.raw`M = -3\ \text{s} - 4\ \text{s}`,
    symbols: [RATE],
  },
});
