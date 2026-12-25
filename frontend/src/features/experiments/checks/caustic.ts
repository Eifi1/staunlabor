import { exhibitChecks } from "../check-types";
import cases from "./caustic.json";

export const CHECKS = exhibitChecks(cases, {
  nephroid: {
    tex: String.raw`P = \bigl(3\cos\varphi + \cos 3\varphi,\ 3\sin\varphi + \sin 3\varphi\bigr), \qquad \frac{|P|}{4}`,
    symbols: [
      { tex: "P", key: "caustic_point" },
      { tex: String.raw`\varphi`, key: "caustic_phi", unit: "°" },
    ],
  },
  cusp: {
    tex: String.raw`f = \frac{R}{2}, \qquad m = R - f`,
    symbols: [
      { tex: "f", key: "caustic_f", unit: "m" },
      { tex: "R", key: "caustic_R", unit: "m" },
      { tex: "m", key: "caustic_meet", unit: "m" },
    ],
  },
  length: {
    tex: String.raw`L = 24a, \qquad a = \frac{R}{4}, \qquad \tfrac12\,L = 12a = 3R`,
    symbols: [
      { tex: "L", key: "caustic_L", unit: "m" },
      { tex: "a", key: "caustic_a", unit: "m" },
      { tex: "R", key: "caustic_R", unit: "m" },
    ],
  },
  cardioid: {
    tex: String.raw`r = 2\,(1 + \cos\varphi), \qquad r(\pi) = 0`,
    symbols: [
      { tex: "r", key: "caustic_r" },
      { tex: String.raw`\varphi`, key: "caustic_phi", unit: "°" },
    ],
  },
  twice: {
    tex: String.raw`\frac{1}{d_o} + \frac{1}{d_i} = \frac{1}{f}, \qquad f = \frac{R}{2}, \qquad d_o = 2R - f`,
    symbols: [
      { tex: "d_o", key: "caustic_do", unit: "m" },
      { tex: "d_i", key: "caustic_di", unit: "m" },
      { tex: "f", key: "caustic_f", unit: "m" },
      { tex: "R", key: "caustic_R", unit: "m" },
    ],
  },
});
