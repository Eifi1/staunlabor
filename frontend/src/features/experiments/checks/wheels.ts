import { exhibitChecks } from "../check-types";
import cases from "./wheels.json";

export const CHECKS = exhibitChecks(cases, {
  road: {
    tex: String.raw`y = -a\cosh\frac{x}{a}, \quad |x| \le a\,\sinh^{-1}1, \qquad L_B = 2a\,\sinh^{-1}1 = 2a\ln\bigl(1 + \sqrt2\bigr)`,
    symbols: [
      { tex: "y", key: "wheels_y", unit: "m" },
      { tex: "x", key: "wheels_x", unit: "m" },
      { tex: "a", key: "wheels_a", unit: "m" },
      { tex: "L_B", key: "wheels_bump", unit: "m" },
    ],
  },
  arc: {
    tex: String.raw`s_B = \ell = 2a`,
    symbols: [
      { tex: "s_B", key: "wheels_arc", unit: "m" },
      { tex: String.raw`\ell`, key: "wheels_side", unit: "m" },
      { tex: "a", key: "wheels_a", unit: "m" },
    ],
  },
  level: {
    tex: String.raw`h_A = R = \frac{\ell}{\sqrt2}`,
    symbols: [
      { tex: "h_A", key: "wheels_axle", unit: "m" },
      { tex: "R", key: "wheels_R", unit: "m" },
      { tex: String.raw`\ell`, key: "wheels_side", unit: "m" },
    ],
  },
  flat: {
    tex: String.raw`\Delta h = R - r = \frac{\ell}{\sqrt2} - \frac{\ell}{2}`,
    symbols: [
      { tex: String.raw`\Delta h`, key: "wheels_bob", unit: "m" },
      { tex: "R", key: "wheels_R", unit: "m" },
      { tex: "r", key: "wheels_r", unit: "m" },
      { tex: String.raw`\ell`, key: "wheels_side", unit: "m" },
    ],
  },
  hexagon: {
    tex: String.raw`a\,\sinh\frac{x_1}{a} = \frac{\ell}{2} = a\tan 30^\circ \quad\Rightarrow\quad L_B = 2x_1 = a\ln 3`,
    symbols: [
      { tex: "x_1", key: "wheels_x1", unit: "m" },
      { tex: "a", key: "wheels_a", unit: "m" },
      { tex: String.raw`\ell`, key: "wheels_side", unit: "m" },
      { tex: "L_B", key: "wheels_bump", unit: "m" },
    ],
  },
  triangle: {
    tex: String.raw`d = \max_{0 \le x \le x_1}\Bigl[2a - a\cosh\frac{x_C - 2x_1}{a} - y_C\Bigr], \quad (x_C,\,y_C) = (x,\,2a) + 2a\,\bigl(\cos(-30^\circ - \varphi),\,\sin(-30^\circ - \varphi)\bigr), \quad \tan\varphi = \sinh\frac{x}{a}`,
    symbols: [
      { tex: "d", key: "wheels_cut", unit: "m" },
      { tex: String.raw`x_C,\,y_C`, key: "wheels_corner_pos", unit: "m" },
      { tex: String.raw`\varphi`, key: "wheels_phi", unit: "°" },
      { tex: "x", key: "wheels_x", unit: "m" },
      { tex: "x_1", key: "wheels_x1", unit: "m" },
      { tex: "a", key: "wheels_a", unit: "m" },
    ],
  },
});
