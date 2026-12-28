import { exhibitChecks } from "../check-types";
import cases from "./hairraiser.json";

const VOLTAGE = { tex: "U", key: "hairraiser_U", unit: "V" };
const RADIUS = { tex: "r", key: "hairraiser_r", unit: "m" };
const FIELD = { tex: "E", key: "hairraiser_E", unit: "V/m" };
const EPSILON = { tex: String.raw`\varepsilon_0`, key: "hairraiser_eps", unit: "F/m" };
const CAPACITY = { tex: "C", key: "hairraiser_C", unit: "F" };
const CURRENT = { tex: "I", key: "hairraiser_I", unit: "A" };
const LEAK = { tex: "R", key: "hairraiser_R", unit: "Ω" };

export const CHECKS = exhibitChecks(cases, {
  ball: { tex: String.raw`U = r\,E`, symbols: [VOLTAGE, RADIUS, FIELD] },
  capacity: { tex: String.raw`C = 4\pi\varepsilon_0\,r`, symbols: [CAPACITY, EPSILON, RADIUS] },
  belt: {
    tex: String.raw`I = \varepsilon_0\,E\,w\,v`,
    symbols: [
      CURRENT,
      EPSILON,
      FIELD,
      { tex: "w", key: "hairraiser_w", unit: "m" },
      { tex: "v", key: "hairraiser_v", unit: "m/s" },
    ],
  },
  dryday: { tex: String.raw`U = R\,I`, symbols: [VOLTAGE, LEAK, CURRENT] },
  climb: {
    tex: String.raw`\begin{gathered} U = R\,I\,\bigl(1 - e^{-t/RC}\bigr) \\[4pt] t = R\,C \end{gathered}`,
    symbols: [VOLTAGE, LEAK, CURRENT, { tex: "t", key: "hairraiser_t", unit: "s" }, CAPACITY],
  },
  stands: {
    tex: String.raw`U = r\,\sqrt{\frac{2\,n\,m\,g}{\varepsilon_0}}`,
    symbols: [
      VOLTAGE,
      RADIUS,
      { tex: "n", key: "hairraiser_n", unit: "1/m²" },
      { tex: "m", key: "hairraiser_m", unit: "kg" },
      { tex: "g", key: "hairraiser_g", unit: "m/s²" },
      EPSILON,
    ],
  },
});
