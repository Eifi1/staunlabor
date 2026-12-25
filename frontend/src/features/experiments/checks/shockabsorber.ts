import { exhibitChecks } from "../check-types";
import cases from "./shockabsorber.json";

const BODY = { tex: "m_s", key: "shockabsorber_ms", unit: "kg" };
const WHEEL = { tex: "m_u", key: "shockabsorber_mu", unit: "kg" };
const SPRING = { tex: "k", key: "shockabsorber_k", unit: "N/m" };
const TYRE = { tex: "k_t", key: "shockabsorber_kt", unit: "N/m" };
const BOTH = { tex: "K", key: "shockabsorber_K", unit: "N/m" };
const DAMPER = { tex: "c", key: "shockabsorber_c", unit: "N·s/m" };

export const CHECKS = exhibitChecks(cases, {
  body: {
    tex: String.raw`f_s = \frac{1}{2\pi}\sqrt{\frac{K}{m_s}}, \quad K = \frac{k\,k_t}{k + k_t}`,
    symbols: [{ tex: "f_s", key: "shockabsorber_fs", unit: "Hz" }, BOTH, BODY, SPRING, TYRE],
  },
  ratio: {
    tex: String.raw`\zeta = \frac{c}{\sqrt{4 K m_s}}, \quad K = \frac{k\,k_t}{k + k_t}`,
    symbols: [{ tex: String.raw`\zeta`, key: "shockabsorber_zeta" }, DAMPER, BOTH, BODY, SPRING, TYRE],
  },
  wheel: {
    tex: String.raw`f_u = \frac{1}{2\pi}\sqrt{\frac{k + k_t}{m_u}}`,
    symbols: [{ tex: "f_u", key: "shockabsorber_fu", unit: "Hz" }, SPRING, TYRE, WHEEL],
  },
  comfort: {
    tex: String.raw`c_1 = k\sqrt{\frac{m_s + m_u}{k_t}}`,
    symbols: [{ tex: "c_1", key: "shockabsorber_c1", unit: "N·s/m" }, SPRING, TYRE, BODY, WHEEL],
  },
  grip: {
    tex: String.raw`\begin{aligned} c_2 &= \frac{1}{M}\sqrt{\frac{k^2 M^3 + A}{k_t}} \\ A &= k_t m_s m_u\,(k_t m_s - 2 k M) \\ M &= m_s + m_u \end{aligned}`,
    symbols: [
      { tex: "c_2", key: "shockabsorber_c2", unit: "N·s/m" },
      { tex: "M", key: "shockabsorber_M", unit: "kg" },
      { tex: "A", key: "shockabsorber_A", unit: "kg³·N²/m²" },
      SPRING,
      TYRE,
      BODY,
      WHEEL,
    ],
  },
  after: {
    tex: String.raw`\begin{aligned} x_s(t) &= \\ \sum_{D(p) = 0} &\frac{k_t\,(c\,p + k)}{D'(p)}\,R(p)\,e^{p t} \\ D(p) &= m_s m_u p^4 + c M p^3 \\ &\quad + (k M + k_t m_s)\,p^2 \\ &\quad + c\,k_t\,p + k\,k_t \end{aligned}`,
    symbols: [
      { tex: "x_s", key: "shockabsorber_xs", unit: "m" },
      { tex: "t", key: "shockabsorber_t", unit: "s" },
      { tex: "p", key: "shockabsorber_p", unit: "1/s" },
      { tex: "D", key: "shockabsorber_D", unit: "N²/m²" },
      { tex: "R", key: "shockabsorber_R", unit: "m·s" },
      { tex: "M", key: "shockabsorber_M", unit: "kg" },
      DAMPER,
      SPRING,
      TYRE,
      BODY,
      WHEEL,
    ],
  },
});
