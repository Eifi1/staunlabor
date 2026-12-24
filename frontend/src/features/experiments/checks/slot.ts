import { exhibitChecks } from "../check-types";
import cases from "./slot.json";

export const CHECKS = exhibitChecks(cases, {
  ruled: {
    tex: String.raw`\rho(z) = a\,\sqrt{1 + \frac{z^2}{c^2}}, \qquad c = \frac{a}{\tan\varphi}`,
    symbols: [
      { tex: String.raw`\rho`, key: "slot_rho", unit: "m" },
      { tex: "a", key: "slot_a", unit: "m" },
      { tex: "z", key: "slot_z", unit: "m" },
      { tex: "c", key: "slot_c", unit: "m" },
      { tex: String.raw`\varphi`, key: "slot_phi", unit: "°" },
    ],
  },
  section: {
    tex: String.raw`x = a\cosh v, \quad z = c\sinh v; \qquad z = -c:\; x = \sqrt2\,a`,
    symbols: [
      { tex: "x", key: "slot_x", unit: "m" },
      { tex: "z", key: "slot_z", unit: "m" },
      { tex: "v", key: "slot_v" },
      { tex: "a", key: "slot_a", unit: "m" },
      { tex: "c", key: "slot_c", unit: "m" },
    ],
  },
  asymptote: {
    tex: String.raw`z = \pm\frac{c}{a}\,x, \qquad \arctan\frac{a}{c} = \varphi`,
    symbols: [
      { tex: "z", key: "slot_z", unit: "m" },
      { tex: "x", key: "slot_x", unit: "m" },
      { tex: "c", key: "slot_c", unit: "m" },
      { tex: "a", key: "slot_a", unit: "m" },
      { tex: String.raw`\varphi`, key: "slot_phi", unit: "°" },
    ],
  },
  bend: {
    tex: String.raw`R_T = \frac{c^2}{a}`,
    symbols: [
      { tex: "R_T", key: "slot_RT", unit: "m" },
      { tex: "c", key: "slot_c", unit: "m" },
      { tex: "a", key: "slot_a", unit: "m" },
    ],
  },
  waist: {
    tex: String.raw`\tfrac12\,\bigl(x_{\max} - x_{\min}\bigr)_{z = 0} = r`,
    symbols: [
      { tex: String.raw`x_{\max},\, x_{\min}`, key: "slot_xrange", unit: "m" },
      { tex: "r", key: "slot_r", unit: "m" },
    ],
  },
});
