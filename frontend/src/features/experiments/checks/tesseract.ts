import { exhibitChecks } from "../check-types";
import cases from "./tesseract.json";

const E = { tex: "E", key: "tesseract_E" };
const N = { tex: "n", key: "tesseract_n" };
const M = { tex: "m", key: "tesseract_m" };
const D = { tex: "D", key: "tesseract_D" };
const Q = { tex: "q", key: "tesseract_q" };
const V = { tex: "V", key: "tesseract_V" };
const VA = { tex: "V_A", key: "tesseract_VA" };
const A = { tex: "a", key: "tesseract_a" };
const B = { tex: "b", key: "tesseract_b" };
const H = { tex: "h", key: "tesseract_h" };
const S = { tex: "s", key: "tesseract_s" };
const ALPHA = { tex: String.raw`\alpha`, key: "tesseract_alpha", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  edges: { tex: String.raw`E = 2^{\,n-m}\binom{n}{m}`, symbols: [E, N, M] },
  nested: { tex: String.raw`q = \left(\frac{D - \tfrac12}{D + \tfrac12}\right)^3`, symbols: [Q, D] },
  frustum: { tex: String.raw`V_A = \frac{h}{3}\left(a^2 + a\,b + b^2\right)`, symbols: [VA, H, A, B] },
  flat: {
    tex: String.raw`D\cos\alpha = \tfrac12 \;\Rightarrow\; V_A = 0`,
    symbols: [D, ALPHA, VA],
  },
  cellfirst: { tex: String.raw`V = 1^3`, symbols: [V] },
  cornerfirst: {
    tex: String.raw`\begin{aligned}V &= \frac{16\sqrt3}{9}\,s^3\\ s &= \sqrt{1 - \tfrac14}\end{aligned}`,
    symbols: [V, S],
  },
});
