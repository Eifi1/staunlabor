import { exhibitChecks } from "../check-types";
import cases from "./railwheel.json";

const R = { tex: "R", key: "railwheel_R", unit: "m" };
const RADIUS = { tex: "r", key: "railwheel_r", unit: "m" };
const SPACING = { tex: "s", key: "railwheel_s", unit: "m" };
const TAPER = { tex: String.raw`\gamma`, key: "railwheel_gamma" };
const WAVE = { tex: String.raw`\lambda`, key: "railwheel_lambda", unit: "m" };
const HALF = { tex: "b", key: "railwheel_b", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  difference: {
    tex: String.raw`\begin{gathered} \Delta r = \frac{2br}{R} \\ 2b = 1.5\ \text{m}, \quad r = 0.46\ \text{m} \\ R = 300\ \text{m} \end{gathered}`,
    symbols: [{ tex: String.raw`\Delta r`, key: "railwheel_dr", unit: "m" }, HALF, RADIUS, R],
  },
  forty: {
    tex: String.raw`\begin{gathered} \lambda = 2\pi\sqrt{\frac{s\,r}{2\gamma}} \\ \gamma = \tfrac{1}{40}, \quad r = 0.5\ \text{m} \end{gathered}`,
    symbols: [WAVE, SPACING, RADIUS, TAPER],
  },
  frequency: {
    tex: String.raw`\begin{gathered} f = \frac{v}{2\pi}\sqrt{\frac{2\gamma}{s\,r}} \\ v = \tfrac{200}{3.6}\ \text{m/s}, \quad \gamma = 0.1 \\ s = 1.5\ \text{m}, \quad r = 0.46\ \text{m} \end{gathered}`,
    symbols: [
      { tex: "f", key: "railwheel_f", unit: "Hz" },
      { tex: "v", key: "railwheel_v", unit: "m/s" },
      TAPER,
      SPACING,
      RADIUS,
    ],
  },
  mirrored: {
    tex: String.raw`\begin{gathered} y(x) = A\cos\frac{2\pi x}{\lambda} \\ y(\tfrac{\lambda}{2}) = -A, \quad A = 3\ \text{mm} \end{gathered}`,
    symbols: [
      { tex: "y", key: "railwheel_y", unit: "m" },
      { tex: "x", key: "railwheel_x", unit: "m" },
      { tex: "A", key: "railwheel_A", unit: "m" },
      WAVE,
    ],
  },
  balance: {
    tex: String.raw`\begin{gathered} y = \frac{r\,b}{\gamma R} \\ r = 0.46\ \text{m}, \quad b = 0.75\ \text{m} \\ \gamma = 0.05, \quad R = 2000\ \text{m} \end{gathered}`,
    symbols: [{ tex: "y", key: "railwheel_y", unit: "m" }, RADIUS, HALF, TAPER, R],
  },
  tightest: {
    tex: String.raw`\begin{gathered} R = \frac{r\,b}{\gamma\,p} \\ r = 0.46\ \text{m}, \quad b = 0.75\ \text{m} \\ \gamma = 0.05, \quad p = 8\ \text{mm} \end{gathered}`,
    symbols: [R, RADIUS, HALF, TAPER, { tex: "p", key: "railwheel_p", unit: "m" }],
  },
});
