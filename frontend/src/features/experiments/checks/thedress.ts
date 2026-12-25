import { exhibitChecks } from "../check-types";
import cases from "./thedress.json";

const X = { tex: "x", key: "thedress_x" };
const LIGHT = { tex: String.raw`Y_1,\ Y_2`, key: "thedress_light", unit: "cd/m²" };
const PLACE = { tex: String.raw`u,\ v`, key: "thedress_uv" };
const PIXEL = { tex: String.raw`u_1,\ v_1`, key: "thedress_uv1" };
const KELVIN = { tex: "T", key: "thedress_T", unit: "K" };
const LEAST = { tex: String.raw`B_{\min}`, key: "thedress_least" };
const SHARES = { tex: String.raw`Z_1,\ Z_E`, key: "thedress_Z" };
const BLUE = { tex: "b^*", key: "thedress_b" };
const SEEN = { tex: String.raw`Y',\ Z'`, key: "thedress_seen" };

const NEAREST = String.raw`\begin{gathered} (u - u_1)^2 + (v - v_1)^2 \\ \text{min.}, \quad u = u(T),\ v = v(T) \end{gathered}`;

export const CHECKS = exhibitChecks(cases, {
  bulb: { tex: String.raw`x(2856\ \text{K}) = 0.44758`, symbols: [X] },
  contrast: {
    tex: String.raw`\frac{Y_1 - Y_2}{Y_1 + Y_2} = \frac{50.85 - 31.48}{50.85 + 31.48}`,
    symbols: [LIGHT],
  },
  sky: { tex: NEAREST, symbols: [PLACE, PIXEL, KELVIN] },
  lamplight: { tex: NEAREST, symbols: [PLACE, PIXEL, KELVIN] },
  least: {
    tex: String.raw`\begin{gathered} B_{\min} = \frac{Z_1}{Z_E} \\[4pt] Z_1 = 0.5085 \cdot \frac{0.45}{0.28} \end{gathered}`,
    symbols: [LEAST, SHARES],
  },
  blue: {
    tex: String.raw`b^* = 200\left(\sqrt[3]{Y'} - \sqrt[3]{Z'}\right)`,
    symbols: [BLUE, SEEN],
  },
});
