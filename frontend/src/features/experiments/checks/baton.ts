import { exhibitChecks } from "../check-types";
import cases from "./baton.json";

const INERTIA = { tex: "I", key: "baton_I", unit: "kg·m²" };
const LENGTH = { tex: "L", key: "baton_L", unit: "m" };
const BALL = { tex: "m_1", key: "baton_m1", unit: "kg" };
const TIP = { tex: "m_2", key: "baton_m2", unit: "kg" };
const UP = { tex: "w", key: "baton_w", unit: "m/s" };
const GRAVITY = { tex: "g", key: "baton_g", unit: "m/s²" };

export const CHECKS = exhibitChecks(cases, {
  peak: {
    tex: String.raw`h = \frac{w^2}{2\,g}`,
    symbols: [{ tex: "h", key: "baton_h", unit: "m" }, UP, GRAVITY],
  },
  balance: {
    tex: String.raw`a = \frac{m_1 \cdot 0 + m_2\,L}{m_1 + m_2}`,
    symbols: [{ tex: "a", key: "baton_a", unit: "m" }, BALL, TIP, LENGTH],
  },
  bare: {
    tex: String.raw`I = \frac{1}{12}\,m\,L^2`,
    symbols: [INERTIA, { tex: "m", key: "baton_m", unit: "kg" }, LENGTH],
  },
  pair: {
    tex: String.raw`I = \frac{m_1\,m_2}{m_1 + m_2}\,L^2`,
    symbols: [INERTIA, BALL, TIP, LENGTH],
  },
  circle: {
    tex: String.raw`z = \omega^2\,r`,
    symbols: [
      { tex: "z", key: "baton_z", unit: "m/s²" },
      { tex: String.raw`\omega`, key: "baton_omega", unit: "rad/s" },
      { tex: "r", key: "baton_r", unit: "m" },
    ],
  },
  mean: {
    tex: String.raw`\begin{aligned} \frac{\sum m_i\,y_i}{\sum m_i} &= w\,t \\ &\quad - \tfrac{1}{2}\,g\,t^2 \end{aligned}`,
    symbols: [
      { tex: "m_i", key: "baton_mi", unit: "kg" },
      { tex: "y_i", key: "baton_yi", unit: "m" },
      UP,
      { tex: "t", key: "baton_t", unit: "s" },
      GRAVITY,
    ],
  },
});
