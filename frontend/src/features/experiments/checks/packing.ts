import { exhibitChecks } from "../check-types";
import cases from "./packing.json";

export const CHECKS = exhibitChecks(cases, {
  rows: {
    tex: String.raw`\eta = \frac{\pi}{2\sqrt{3}} = 0.9069`,
    symbols: [{ tex: String.raw`\eta`, key: "packing_eta" }],
  },
  squares: {
    tex: String.raw`\eta = \frac{\pi\,(d/2)^2}{d^2} = \frac{\pi}{4} = 0.7854`,
    symbols: [
      { tex: String.raw`\eta`, key: "packing_eta" },
      { tex: "d", key: "packing_d", unit: "m" },
    ],
  },
  gap: { tex: "N = 6", symbols: [{ tex: "N", key: "packing_N" }] },
  space: {
    tex: String.raw`\eta_3 = \frac{\pi}{3\sqrt{2}} = 0.740480489`,
    symbols: [{ tex: String.raw`\eta_3`, key: "packing_eta3" }],
  },
  copper: {
    tex: String.raw`\rho = \frac{4\,m}{a^3} = \frac{4 \cdot 63.546\,\mathrm{g}\,/\,6.02214\cdot 10^{23}}{(3.615\cdot 10^{-8}\,\mathrm{cm})^3}`,
    symbols: [
      { tex: String.raw`\rho`, key: "packing_rho", unit: "g/cm³" },
      { tex: "m", key: "packing_m", unit: "g" },
      { tex: "a", key: "packing_a", unit: "cm" },
    ],
  },
  alone: {
    tex: String.raw`\bar h = \frac{\int h\,e^{-h/A}\,\mathrm{d}h}{\int e^{-h/A}\,\mathrm{d}h} \approx A`,
    symbols: [
      { tex: String.raw`\bar h`, key: "packing_hmean" },
      { tex: "A", key: "packing_A" },
    ],
  },
});
