import { exhibitChecks } from "../check-types";
import cases from "./rulerbuzz.json";

const F = { tex: "f", key: "rulerbuzz_f", unit: "Hz" };
const L = { tex: "L", key: "rulerbuzz_L", unit: "m" };
const D = { tex: "d", key: "rulerbuzz_d", unit: "m" };
const E = { tex: "E", key: "rulerbuzz_E", unit: "Pa" };
const RHO = { tex: String.raw`\rho`, key: "rulerbuzz_rho", unit: "kg/m³" };
const A = { tex: "a", key: "rulerbuzz_a", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  tone: {
    tex: String.raw`f = \frac{3.5160}{2\pi\,L^2}\sqrt{\frac{E\,d^2}{12\,\rho}}`,
    symbols: [F, L, E, D, RHO],
  },
  half: {
    tex: String.raw`\frac{f(L/2)}{f(L)} = \frac{L^2}{(L/2)^2} = 4`,
    symbols: [F, L],
  },
  thick: {
    tex: String.raw`\frac{f(2d)}{f(d)} = \frac{2d/\sqrt{12}}{d/\sqrt{12}} = 2`,
    symbols: [F, D],
  },
  beech: {
    tex: String.raw`f = \frac{1.8751^2}{2\pi\,L^2}\,\frac{d}{\sqrt{12}}\sqrt{\frac{E}{\rho}}`,
    symbols: [F, L, D, E, RHO],
  },
  edge: {
    tex: String.raw`\begin{gathered} f_{\downarrow} \approx \frac{3.5160}{2\pi\,L_{\downarrow}^2}\sqrt{\frac{E\,d^2}{12\,\rho}}, \\[0.4em] L_{\downarrow} = L + \tfrac{1}{4}\,a \end{gathered}`,
    symbols: [
      { tex: String.raw`f_{\downarrow}`, key: "rulerbuzz_fu", unit: "Hz" },
      { tex: String.raw`L_{\downarrow}`, key: "rulerbuzz_Lu", unit: "m" },
      L,
      A,
      E,
      D,
      RHO,
    ],
  },
  round: {
    tex: String.raw`\begin{gathered} f = \frac{2}{1/f_{\uparrow} + 1/f_{\downarrow}}, \\[0.4em] L_{\uparrow} = L + a, \\[0.2em] L_{\downarrow} \approx L + \tfrac{1}{4}\,a \end{gathered}`,
    symbols: [
      F,
      { tex: String.raw`f_{\uparrow}`, key: "rulerbuzz_fo", unit: "Hz" },
      { tex: String.raw`f_{\downarrow}`, key: "rulerbuzz_fu", unit: "Hz" },
      { tex: String.raw`L_{\uparrow}`, key: "rulerbuzz_Lo", unit: "m" },
      { tex: String.raw`L_{\downarrow}`, key: "rulerbuzz_Lu", unit: "m" },
      L,
      A,
    ],
  },
});
