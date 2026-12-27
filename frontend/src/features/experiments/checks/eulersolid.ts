import { exhibitChecks } from "../check-types";
import cases from "./eulersolid.json";

const V = { tex: "V", key: "eulersolid_V" };
const E = { tex: "E", key: "eulersolid_E" };
const F = { tex: "F", key: "eulersolid_F" };
const P = { tex: "P", key: "eulersolid_P" };
const H = { tex: "H", key: "eulersolid_H" };
const V5 = { tex: "V_5", key: "eulersolid_V5" };
const N = { tex: "n", key: "eulersolid_n" };
const Q = { tex: "q", key: "eulersolid_q" };

export const CHECKS = exhibitChecks(cases, {
  convex: { tex: "V - E + F = 2", symbols: [V, E, F] },
  ring: { tex: "V - E + F = 0", symbols: [V, E, F] },
  corners: { tex: String.raw`V = \frac{5P + 6H}{3}`, symbols: [V, P, H] },
  pentagons: { tex: String.raw`\frac{P}{6} = 2`, symbols: [P] },
  dome: { tex: "V_5 = 12", symbols: [V5] },
  regular: {
    tex: String.raw`E = \frac{1}{\frac1n + \frac1q - \frac12}`,
    symbols: [E, N, Q],
  },
});
