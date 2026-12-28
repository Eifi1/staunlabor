import { exhibitChecks } from "../check-types";
import cases from "./stackedballs.json";
import { G } from "./symbols";

const CLIMB = { tex: "H", key: "stackedballs_H", unit: "m" };
const DROP = { tex: "h", key: "stackedballs_h", unit: "m" };
const LOWER = { tex: "m_1", key: "stackedballs_m1", unit: "kg" };
const UPPER = { tex: "m_2", key: "stackedballs_m2", unit: "kg" };
const FLOOR = { tex: "e_1", key: "stackedballs_e1" };
const BALLS = { tex: "e_2", key: "stackedballs_e2" };

export const CHECKS = exhibitChecks(cases, {
  limit: {
    tex: String.raw`\frac{H}{h} \to (e_1 + e_2 + e_1 e_2)^2 = 3^2`,
    symbols: [CLIMB, DROP, FLOOR, BALLS],
  },
  elastic: {
    tex: String.raw`\begin{gathered} w_2 = \sqrt{2gh} \\ {} \cdot \left(3 - \frac{4}{m_1/m_2 + 1}\right) \end{gathered}`,
    symbols: [{ tex: "w_2", key: "stackedballs_w2", unit: "m/s" }, G, DROP, LOWER, UPPER],
  },
  losses: {
    tex: String.raw`\begin{gathered}H = h\left(\frac{e^2 + 2e - \mu}{1 + \mu}\right)^2 \\ \mu = \frac{m_2}{m_1}\end{gathered}`,
    symbols: [
      CLIMB,
      DROP,
      { tex: "e", key: "stackedballs_e" },
      { tex: String.raw`\mu`, key: "stackedballs_mu" },
      UPPER,
      LOWER,
    ],
  },
  basketball: {
    tex: String.raw`H_1 = e_1^2\,h`,
    symbols: [{ tex: "H_1", key: "stackedballs_H1", unit: "m" }, FLOOR, DROP],
  },
  lost: {
    tex: String.raw`\Delta = (1 - e_2^2)\,\frac{m_1 m_2\,(1 + e_1)^2}{(m_1 + m_2)^2}`,
    symbols: [{ tex: String.raw`\Delta`, key: "stackedballs_delta" }, FLOOR, BALLS, LOWER, UPPER],
  },
  everything: {
    tex: String.raw`m_2\,g\,H = (m_1 + m_2)\,g\,h`,
    symbols: [UPPER, G, CLIMB, LOWER, DROP],
  },
});
