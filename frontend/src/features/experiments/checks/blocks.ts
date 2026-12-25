import { exhibitChecks } from "../check-types";
import cases from "./blocks.json";

export const CHECKS = exhibitChecks(cases, {
  equal: {
    tex: String.raw`M = m:\ \ \theta = \arctan 1 = \frac{\pi}{4}, \quad \frac{\pi}{\theta} = 4 \in \mathbb{Z} \ \Rightarrow\ N = \frac{\pi}{\theta} - 1 = 3`,
    symbols: [
      { tex: "m, M", key: "blocks_masses", unit: "kg" },
      { tex: String.raw`\theta`, key: "blocks_theta", unit: "rad" },
      { tex: "N", key: "blocks_N" },
    ],
  },
  hundred: {
    tex: String.raw`\theta = \tan^{-1}\sqrt{\frac{m}{M}} = \tan^{-1}\frac{1}{10}, \qquad N = \left\lceil \frac{\pi}{\theta} \right\rceil - 1 = \lceil 31.52 \rceil - 1 = 31`,
    symbols: [
      { tex: "m, M", key: "blocks_masses", unit: "kg" },
      { tex: String.raw`\theta`, key: "blocks_theta", unit: "rad" },
      { tex: "N", key: "blocks_N" },
    ],
  },
  million: {
    tex: String.raw`\frac{M}{m} = 10^6:\quad N = \left\lceil \frac{\pi}{\tan^{-1} 10^{-3}} \right\rceil - 1 = \lceil 3141.59 \rceil - 1 = 3141`,
    symbols: [
      { tex: "m, M", key: "blocks_masses", unit: "kg" },
      { tex: "N", key: "blocks_N" },
    ],
  },
  first_push: {
    tex: String.raw`v_{B2} = \frac{2\,m_A}{m_A + m_B}\,v_{A1} + \frac{m_B - m_A}{m_A + m_B}\,v_{B1}, \qquad v_{B1} = 0`,
    symbols: [
      { tex: "m_A", key: "blocks_mA", unit: "kg" },
      { tex: "m_B", key: "blocks_mB", unit: "kg" },
      { tex: "v_{A1}", key: "blocks_vA1", unit: "m/s" },
      { tex: "v_{B1}, v_{B2}", key: "blocks_vB", unit: "m/s" },
    ],
  },
  last_hit: {
    tex: String.raw`X = \sqrt{m}\,a, \quad Y_k = \sqrt{m}\,a\,\cot(k\,\theta), \qquad t_k = \frac{\sqrt{M}\,(a + b) - Y_k}{\sqrt{M}\,V_0}, \quad k = \left\lceil \frac{\pi}{\theta} \right\rceil - 1`,
    symbols: [
      { tex: "X, Y_k", key: "blocks_XY", unit: "√kg·m" },
      { tex: "a", key: "blocks_a", unit: "m" },
      { tex: "b", key: "blocks_b", unit: "m" },
      { tex: "k", key: "blocks_k" },
      { tex: String.raw`\theta`, key: "blocks_theta", unit: "rad" },
      { tex: "V_0", key: "blocks_V0", unit: "m/s" },
      { tex: "t_k", key: "blocks_tk", unit: "s" },
    ],
  },
  lossy: {
    tex: String.raw`v^* = \frac{m\,u + M\,V}{m + M}, \quad u' - v^* = -C_R\,(u - v^*), \quad V' - v^* = -C_R\,(V - v^*), \qquad u'_{\text{W}} = -e\,u`,
    symbols: [
      { tex: "v^*", key: "blocks_vstar", unit: "m/s" },
      { tex: "u, V", key: "blocks_speeds", unit: "m/s" },
      { tex: "m, M", key: "blocks_masses", unit: "kg" },
      { tex: "C_R = e", key: "blocks_CR" },
    ],
  },
});
