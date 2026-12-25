import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./crane.json";

const HOOK: CheckSymbol = { tex: "m_T", key: "crane_mT", unit: "t" };
const LIMIT: CheckSymbol = { tex: "C", key: "crane_C", unit: "t·m" };
const REACH: CheckSymbol = { tex: "r", key: "crane_r", unit: "m" };
const OWN: CheckSymbol = { tex: "M_0", key: "crane_M0", unit: "t·m" };
const COUNTER: CheckSymbol = { tex: "G", key: "crane_G", unit: "t" };
const ARM: CheckSymbol = { tex: "a", key: "crane_a", unit: "m" };
const CRANE: CheckSymbol = { tex: "m_K", key: "crane_mK", unit: "t" };
const HALF: CheckSymbol = { tex: "h", key: "crane_h", unit: "m" };

const curve = (reach: string) => ({
  tex: String.raw`\begin{aligned}
    m &= \frac{C}{r} - m_T, \qquad r = ${reach}\ \text{m} \\
    C &= 85.5\ \text{t}\cdot\text{m}, \quad m_T = 0.41\ \text{t}
  \end{aligned}`,
  symbols: [{ tex: "m", key: "crane_m", unit: "t" }, LIMIT, REACH, HOOK],
});

export const CHECKS = exhibitChecks(cases, {
  thirty: curve("30"),
  twenty: curve("20"),
  half: {
    tex: String.raw`\begin{gathered} (m + m_T)\,r = \tfrac12\,C \\ r = 50\ \text{m} \end{gathered}`,
    symbols: [{ tex: "m", key: "crane_even", unit: "t" }, HOOK, REACH, LIMIT],
  },
  full: {
    tex: String.raw`M = M_0 + C - G\,a = \tfrac12\,C`,
    symbols: [{ tex: "M", key: "crane_M", unit: "t·m" }, OWN, LIMIT, COUNTER, ARM],
  },
  forwards: {
    tex: String.raw`\begin{aligned}
      &(m + m_T)(r - h) + M_0 \\
      &\quad = m_K\,h + G\,(a + h)
    \end{aligned}`,
    symbols: [{ tex: "m", key: "crane_tips", unit: "t" }, HOOK, REACH, HALF, OWN, CRANE, COUNTER, ARM],
  },
  backwards: {
    tex: String.raw`\begin{aligned}
      &G\,(a - h) \\
      &\;\, = m_K\,h + M_0 + m_T\,(r + h)
    \end{aligned}`,
    symbols: [{ tex: "G", key: "crane_Gmost", unit: "t" }, ARM, HALF, CRANE, OWN, HOOK, REACH],
  },
});
