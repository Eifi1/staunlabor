import { exhibitChecks } from "../check-types";
import cases from "./doorcloser.json";

const INERTIA = { tex: "I", key: "doorcloser_I", unit: "kg·m²" };
const SPRING = { tex: "k", key: "doorcloser_k", unit: "N·m/rad" };
const CRITICAL = { tex: "c_c", key: "doorcloser_cc", unit: "N·m·s/rad" };
const FIRST = { tex: String.raw`\theta_0`, key: "doorcloser_theta0", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  plate: {
    tex: String.raw`I = \frac{m\,b^2}{3} = \frac{60 \cdot 0.9^2}{3}`,
    symbols: [INERTIA, { tex: "m", key: "doorcloser_m", unit: "kg" }, { tex: "b", key: "doorcloser_b", unit: "m" }],
  },
  critical: {
    tex: String.raw`\begin{aligned} c_c &= 2\sqrt{k\,I} \\ &= 2\sqrt{12 \cdot 16.2} \end{aligned}`,
    symbols: [CRITICAL, SPRING, INERTIA],
  },
  quarter: {
    tex: String.raw`t_1 = \frac{\pi}{2}\sqrt{\frac{I}{k}}`,
    symbols: [{ tex: "t_1", key: "doorcloser_T4", unit: "s" }, INERTIA, SPRING],
  },
  overshoot: {
    tex: String.raw`\theta_1 = \theta_0\,e^{-\pi\zeta/\sqrt{1 - \zeta^2}}`,
    symbols: [
      { tex: String.raw`\theta_1`, key: "doorcloser_theta1", unit: "°" },
      FIRST,
      { tex: String.raw`\zeta`, key: "doorcloser_zeta" },
    ],
  },
  quickest: {
    tex: String.raw`\begin{gathered} c_q = c_c\,\frac{L}{\sqrt{\pi^2 + L^2}} \\ L = \ln 90 \end{gathered}`,
    symbols: [{ tex: "c_q", key: "doorcloser_cq", unit: "N·m·s/rad" }, CRITICAL, { tex: "L", key: "doorcloser_L" }],
  },
  creep: {
    tex: String.raw`\begin{gathered} r_{1,2} = \frac{c \mp \sqrt{c^2 - 4kI}}{2I} \\[4pt] t = \frac{1}{r_1}\,\ln\frac{90\,r_2}{r_2 - r_1} \end{gathered}`,
    symbols: [
      { tex: "t", key: "doorcloser_t", unit: "s" },
      { tex: "r_1", key: "doorcloser_r1", unit: "1/s" },
      { tex: "r_2", key: "doorcloser_r2", unit: "1/s" },
      { tex: "c", key: "doorcloser_c", unit: "N·m·s/rad" },
      SPRING,
      INERTIA,
    ],
  },
});
