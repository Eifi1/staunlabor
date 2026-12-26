import { exhibitChecks } from "../check-types";
import cases from "./mandelbrot.json";

const Z3 = { tex: "|z_3|", key: "mandelbrot_z3" };
const P = { tex: "p", key: "mandelbrot_p" };
const N = { tex: "N", key: "mandelbrot_N" };
const E = { tex: String.raw`\varepsilon`, key: "mandelbrot_e" };
const G = { tex: "g", key: "mandelbrot_g" };

export const CHECKS = exhibitChecks(cases, {
  flight: { tex: String.raw`0 \to 1 \to 2 \to 5`, symbols: [Z3] },
  two: { tex: String.raw`0 \to -1 \to 0 \to -1`, symbols: [P] },
  rabbit: { tex: "p = 3", symbols: [P] },
  cusp: { tex: String.raw`N(10^{-4}) = 312`, symbols: [N] },
  valley: { tex: String.raw`\varepsilon\,N \to \pi`, symbols: [E, N] },
  grain: { tex: String.raw`g = \frac{3\cdot 10^{-13}/400}{2^{-53}}`, symbols: [G] },
});
