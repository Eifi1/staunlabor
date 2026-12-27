import { exhibitChecks } from "../check-types";
import cases from "./pinhole.json";

const SUN = { tex: "s", key: "pinhole_s", unit: "mm" };
const HOLE = { tex: "d", key: "pinhole_d", unit: "mm" };
const AWAY = { tex: "L", key: "pinhole_L", unit: "mm" };
const ANGLE = { tex: String.raw`\theta`, key: "pinhole_theta", unit: "rad" };
const EDGE = { tex: "B", key: "pinhole_B", unit: "mm" };

export const CHECKS = exhibitChecks(cases, {
  image: { tex: String.raw`s = \theta\,L`, symbols: [SUN, ANGLE, AWAY] },
  edge: { tex: String.raw`B = \theta\,L + d`, symbols: [EDGE, ANGLE, AWAY, HOLE] },
  ruler: { tex: String.raw`B = \theta\,L + d`, symbols: [EDGE, ANGLE, AWAY, HOLE] },
  best: {
    tex: String.raw`d_\text{b} = \sqrt{2.44\,\lambda L}`,
    symbols: [
      { tex: String.raw`d_\text{b}`, key: "pinhole_db", unit: "mm" },
      { tex: String.raw`\lambda`, key: "pinhole_lambda", unit: "mm" },
      AWAY,
    ],
  },
  even: {
    tex: String.raw`L_= = \frac{d}{\theta}`,
    symbols: [{ tex: "L_=", key: "pinhole_Leven", unit: "mm" }, HOLE, ANGLE],
  },
  middle: {
    tex: String.raw`\frac{E}{E_0} = \left(\frac{d}{\theta\,L}\right)^2`,
    symbols: [
      { tex: "E", key: "pinhole_E", unit: "W/m²" },
      { tex: "E_0", key: "pinhole_E0", unit: "W/m²" },
      HOLE,
      ANGLE,
      AWAY,
    ],
  },
});
