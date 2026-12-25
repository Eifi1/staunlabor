import { exhibitChecks } from "../check-types";
import cases from "./queue.json";

export const CHECKS = exhibitChecks(cases, {
  nine: {
    tex: String.raw`L = \frac{\varrho}{1 - \varrho} = \frac{0.9}{1 - 0.9} = 9`,
    symbols: [
      { tex: "L", key: "queue_L" },
      { tex: String.raw`\varrho`, key: "queue_rho" },
    ],
  },
  telephone: {
    tex: String.raw`P = 1 - f(0) = 1 - 0.100`,
    symbols: [
      { tex: "P", key: "queue_P" },
      { tex: "f(0)", key: "queue_f" },
    ],
  },
  together: {
    tex: String.raw`W_q = \frac{C}{c\,(1 - \varrho)}\,s = \frac{0.8526}{2 \cdot 0.1} \cdot 1\ \text{min}`,
    symbols: [
      { tex: "W_q", key: "queue_Wq", unit: "min" },
      { tex: "C", key: "queue_C" },
      { tex: "c", key: "queue_c" },
      { tex: String.raw`\varrho`, key: "queue_rho" },
      { tex: "s", key: "queue_s", unit: "min" },
    ],
  },
  spare: {
    tex: String.raw`W_q = \frac{C}{c\,(1 - \varrho)}\,s = \frac{0.9256}{2 \cdot 0.05} \cdot 1\ \text{min}`,
    symbols: [
      { tex: "W_q", key: "queue_Wq", unit: "min" },
      { tex: "C", key: "queue_C" },
      { tex: "c", key: "queue_c" },
      { tex: String.raw`\varrho`, key: "queue_rho" },
      { tex: "s", key: "queue_s", unit: "min" },
    ],
  },
  even: {
    tex: String.raw`L_q = \frac{\varrho^2}{2\,(1 - \varrho)} = \frac{(2/3)^2}{2 \cdot 1/3}`,
    symbols: [
      { tex: "L_q", key: "queue_Lq" },
      { tex: String.raw`\varrho`, key: "queue_rho" },
    ],
  },
  morning: {
    tex: String.raw`L(200\ \text{min}) = 9 \cdot (1 - 0.150)`,
    symbols: [{ tex: "L(t)", key: "queue_Lt" }],
  },
});
