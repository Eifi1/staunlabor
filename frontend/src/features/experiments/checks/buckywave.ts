import { exhibitChecks } from "../check-types";
import cases from "./buckywave.json";

const LAMBDA = { tex: String.raw`\lambda`, key: "buckywave_lambda", unit: "pm" };
const H = { tex: "h", key: "buckywave_h", unit: "J·s" };
const MASS = { tex: "m", key: "buckywave_m", unit: "kg" };
const SPEED = { tex: "v", key: "buckywave_v", unit: "m/s" };
const PERIOD = { tex: "d", key: "buckywave_d", unit: "nm" };

export const CHECKS = exhibitChecks(cases, {
  slow: {
    tex: String.raw`\lambda = \frac{h}{m\,v}, \quad v = 80\ \text{m/s}`,
    symbols: [LAMBDA, H, MASS, SPEED],
  },
  fast: {
    tex: String.raw`\lambda = \frac{h}{m\,v}, \quad v = 215\ \text{m/s}`,
    symbols: [LAMBDA, H, MASS, SPEED],
  },
  first: {
    tex: String.raw`x_1 = \frac{\lambda\,L}{d} = 50\ \text{µm} \cdot \frac{1.2\ \text{m}}{1\ \text{m}}`,
    symbols: [
      { tex: "x_1", key: "buckywave_x", unit: "µm" },
      LAMBDA,
      { tex: "L", key: "buckywave_L", unit: "m" },
      PERIOD,
    ],
  },
  side: {
    tex: String.raw`P_1 = \left(\frac{\sin u}{u}\right)^{\!2}, \quad u = \frac{\pi\,a}{d}`,
    symbols: [
      { tex: "P_1", key: "buckywave_P" },
      { tex: "u", key: "buckywave_u", unit: "rad" },
      { tex: "a", key: "buckywave_a", unit: "nm" },
      PERIOD,
    ],
  },
  reach: {
    tex: String.raw`\ell = \lambda\,\frac{v}{\Delta v} = \frac{h}{m\,\Delta v}`,
    symbols: [
      { tex: String.raw`\ell`, key: "buckywave_l", unit: "pm" },
      LAMBDA,
      H,
      MASS,
      SPEED,
      { tex: String.raw`\Delta v`, key: "buckywave_dv", unit: "m/s" },
    ],
  },
});
