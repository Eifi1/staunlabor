import { exhibitChecks } from "../check-types";
import cases from "./snowshoe.json";

const STRENGTH = { tex: String.raw`\sigma`, key: "snowshoe_sigma", unit: "g/cm²" };
const DENSITY = { tex: String.raw`\rho`, key: "snowshoe_rho", unit: "kg/m³" };
const WATER = { tex: String.raw`\rho_\text{W}`, key: "snowshoe_rhoW", unit: "kg/m³" };
const CARRIES = { tex: String.raw`\rho_1`, key: "snowshoe_rho1", unit: "kg/m³" };
const LOAD = { tex: "p", key: "snowshoe_p", unit: "g/cm²" };
const DENSE = String.raw`\rho_1 = \rho_\text{W}\left(\frac{p}{35\,500}\right)^{1/3.92}`;

export const CHECKS = exhibitChecks(cases, {
  settled: {
    tex: String.raw`\sigma = 35\,500\left(\frac{\rho}{\rho_\text{W}}\right)^{3.92}`,
    symbols: [STRENGTH, DENSITY, WATER],
  },
  fresh: {
    tex: String.raw`\sigma = 6.67\;e^{10.24\,\rho/\rho_\text{W}}`,
    symbols: [STRENGTH, DENSITY, WATER],
  },
  coyote: { tex: DENSE, symbols: [CARRIES, WATER, LOAD] },
  wolf: { tex: DENSE, symbols: [CARRIES, WATER, LOAD] },
  moose: { tex: DENSE, symbols: [CARRIES, WATER, LOAD] },
  sink: {
    tex: String.raw`\begin{aligned} \rho_1 &= \rho_\text{W}\left(\frac{p}{35\,500}\right)^{1/3.92} \\ s &= h\left(1 - \frac{\rho}{\rho_1}\right) \end{aligned}`,
    symbols: [
      { tex: "s", key: "snowshoe_s", unit: "cm" },
      { tex: "h", key: "snowshoe_h", unit: "cm" },
      DENSITY,
      CARRIES,
      WATER,
      LOAD,
    ],
  },
});
