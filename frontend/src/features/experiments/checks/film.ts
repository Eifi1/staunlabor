import { exhibitChecks } from "../check-types";
import cases from "./film.json";

export const CHECKS = exhibitChecks(cases, {
  tear: {
    tex: String.raw`u = \coth u, \qquad \frac{h_\text{max}}{R} = \frac{2x_0}{y_0} = 2\,\operatorname{csch} u`,
    symbols: [
      { tex: "u", key: "film_u_tear" },
      { tex: String.raw`h_\text{max}`, key: "film_hmax", unit: "m" },
      { tex: "R", key: "film_R", unit: "m" },
      { tex: "x_0", key: "film_x0", unit: "m" },
      { tex: "y_0", key: "film_y0", unit: "m" },
    ],
  },
  critical_area: {
    tex: String.raw`\bar A = \frac{S}{2\pi R^2}, \qquad S = 2\pi a^2\left[\cosh^{-1}\frac{R}{a} + \tfrac12\sinh\!\left(2\cosh^{-1}\frac{R}{a}\right)\right], \qquad a = \frac{R}{\cosh u}`,
    symbols: [
      { tex: String.raw`\bar A`, key: "film_Abar" },
      { tex: "S", key: "film_S", unit: "m²" },
      { tex: "R", key: "film_R", unit: "m" },
      { tex: "a", key: "film_a", unit: "m" },
      { tex: "u", key: "film_u_tear" },
    ],
  },
  flat: {
    tex: String.raw`y_0 = a\cosh\frac{x_0}{a}, \qquad A = \pi a^2\left[\sinh\frac{2x_0}{a} + \frac{2x_0}{a}\right]`,
    symbols: [
      { tex: "y_0", key: "film_y0", unit: "m" },
      { tex: "a", key: "film_a", unit: "m" },
      { tex: "x_0", key: "film_x0", unit: "m" },
      { tex: "A", key: "film_A", unit: "m²" },
    ],
  },
  deep: {
    tex: String.raw`y_0 = a\cosh\frac{x_0}{a}, \qquad A = \pi a^2\left[\sinh\frac{2x_0}{a} + \frac{2x_0}{a}\right]`,
    symbols: [
      { tex: "y_0", key: "film_y0", unit: "m" },
      { tex: "a", key: "film_a", unit: "m" },
      { tex: "x_0", key: "film_x0", unit: "m" },
      { tex: "A", key: "film_A", unit: "m²" },
    ],
  },
  equal: {
    tex: String.raw`u\sqrt{u^2 - 1} + \cosh^{-1}u - u^2 = 0, \qquad \frac{h_0}{R} = \frac{2x_0}{y_0} = \frac{2\cosh^{-1}u}{u}`,
    symbols: [
      { tex: "u", key: "film_u_equal" },
      { tex: "h_0", key: "film_h0", unit: "m" },
      { tex: "R", key: "film_R", unit: "m" },
      { tex: "x_0", key: "film_x0", unit: "m" },
      { tex: "y_0", key: "film_y0", unit: "m" },
    ],
  },
});
