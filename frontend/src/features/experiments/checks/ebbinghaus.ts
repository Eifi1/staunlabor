import { exhibitChecks } from "../check-types";
import cases from "./ebbinghaus.json";

const E = { tex: "E", key: "ebbinghaus_E", unit: "%" };
const X = { tex: "x", key: "ebbinghaus_x", unit: "°" };
const G = { tex: "g", key: "ebbinghaus_g" };

export const CHECKS = exhibitChecks(cases, {
  near: {
    tex: String.raw`\begin{aligned} g &= -2.22\,x^{0.03168} + 2.227 \\ E &= 2^{g} - 1 \end{aligned}`,
    symbols: [E, G, X],
  },
  far: {
    tex: String.raw`\begin{aligned} g &= 0.06759\,x^{-0.3819} - 0.3056 \\ E &= 2^{g} - 1 \end{aligned}`,
    symbols: [E, G, X],
  },
  turn: {
    tex: String.raw`g(x_0) = 0, \quad x_0 \approx 1.2^\circ`,
    symbols: [G, { tex: "x_0", key: "ebbinghaus_x0", unit: "°" }],
  },
  people: {
    tex: String.raw`\frac{D'}{D} = 2^{\bar g}, \quad \bar g = \frac{1}{12}\sum_{i=1}^{12} g_i`,
    symbols: [
      { tex: "D'", key: "ebbinghaus_D2" },
      { tex: "D", key: "ebbinghaus_D" },
      { tex: String.raw`\bar g`, key: "ebbinghaus_mean" },
      { tex: "g_i", key: "ebbinghaus_gi" },
    ],
  },
  between: {
    tex: String.raw`V = \frac{1 + E_\text{s}}{1 + E_\text{l}} - 1 = 2^{\,g_\text{s} - g_\text{l}} - 1`,
    symbols: [
      { tex: "V", key: "ebbinghaus_V", unit: "%" },
      { tex: String.raw`E_\text{s},\ g_\text{s}`, key: "ebbinghaus_s" },
      { tex: String.raw`E_\text{l},\ g_\text{l}`, key: "ebbinghaus_l" },
    ],
  },
  double: {
    tex: String.raw`\begin{aligned} x^b &\approx 1 + b\,\ln x \\ q &\approx 2^{\,a\,b\,\ln 2} - 1 \end{aligned}`,
    symbols: [
      { tex: "q", key: "ebbinghaus_q", unit: "%" },
      { tex: "a", key: "ebbinghaus_a" },
      { tex: "b", key: "ebbinghaus_b" },
      X,
    ],
  },
});
