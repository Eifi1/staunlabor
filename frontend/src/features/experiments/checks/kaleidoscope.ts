import { exhibitChecks } from "../check-types";
import cases from "./kaleidoscope.json";

export const CHECKS = exhibitChecks(cases, {
  right: {
    tex: String.raw`N = \frac{360^\circ}{\alpha} - 1 = \frac{360^\circ}{90^\circ} - 1`,
    symbols: [
      { tex: "N", key: "kaleidoscope_N" },
      { tex: String.raw`\alpha`, key: "kaleidoscope_alpha", unit: "°" },
    ],
  },
  sixty: {
    tex: String.raw`N = \frac{360^\circ}{\alpha} - 1 = \frac{360^\circ}{60^\circ} - 1`,
    symbols: [
      { tex: "N", key: "kaleidoscope_N" },
      { tex: String.raw`\alpha`, key: "kaleidoscope_alpha", unit: "°" },
    ],
  },
  eighth: {
    tex: String.raw`N = \frac{360^\circ}{\alpha} - 1 = \frac{360^\circ}{45^\circ} - 1`,
    symbols: [
      { tex: "N", key: "kaleidoscope_N" },
      { tex: String.raw`\alpha`, key: "kaleidoscope_alpha", unit: "°" },
    ],
  },
  twelfth: {
    tex: String.raw`N = \frac{360^\circ}{\alpha} - 1 = \frac{360^\circ}{30^\circ} - 1`,
    symbols: [
      { tex: "N", key: "kaleidoscope_N" },
      { tex: String.raw`\alpha`, key: "kaleidoscope_alpha", unit: "°" },
    ],
  },
  odd: {
    tex: String.raw`N = \frac{360^\circ}{\alpha} = \frac{360^\circ}{72^\circ}`,
    symbols: [
      { tex: "N", key: "kaleidoscope_N" },
      { tex: String.raw`\alpha`, key: "kaleidoscope_alpha", unit: "°" },
    ],
  },
  turned: {
    tex: String.raw`\varphi = \theta + 2\alpha`,
    symbols: [
      { tex: String.raw`\varphi`, key: "kaleidoscope_phi", unit: "°" },
      { tex: String.raw`\theta`, key: "kaleidoscope_theta", unit: "°" },
      { tex: String.raw`\alpha`, key: "kaleidoscope_alpha", unit: "°" },
    ],
  },
});
