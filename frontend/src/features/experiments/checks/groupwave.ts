import { exhibitChecks } from "../check-types";
import cases from "./groupwave.json";

const GROUP = { tex: "c_g", key: "groupwave_cg", unit: "cm/s" };
const CREST = { tex: "c", key: "groupwave_c", unit: "cm/s" };
const WAVE = { tex: String.raw`\lambda`, key: "groupwave_lambda", unit: "cm" };
const GRAVITY = { tex: "g", key: "groupwave_g", unit: "m/s²" };
const TENSION = { tex: String.raw`\sigma`, key: "groupwave_sigma", unit: "N/m" };
const DENSITY = { tex: String.raw`\rho`, key: "groupwave_rho", unit: "kg/m³" };

export const CHECKS = exhibitChecks(cases, {
  half: {
    tex: String.raw`c_g = \frac{1}{2} \sqrt{\frac{g\,\lambda}{2\pi}}, \quad \lambda = 10\ \text{m}`,
    symbols: [GROUP, GRAVITY, WAVE],
  },
  ripples: {
    tex: String.raw`\frac{c}{c_g} = \frac{2}{3}`,
    symbols: [CREST, GROUP],
  },
  alike: {
    tex: String.raw`\lambda_m = 2\pi \sqrt{\frac{\sigma}{\rho\,g}}`,
    symbols: [{ tex: String.raw`\lambda_m`, key: "groupwave_lambdam", unit: "cm" }, TENSION, DENSITY, GRAVITY],
  },
  slowest: {
    tex: String.raw`c_m = \sqrt[4]{\frac{4\,g\,\sigma}{\rho}}`,
    symbols: [{ tex: "c_m", key: "groupwave_cm", unit: "cm/s" }, GRAVITY, TENSION, DENSITY],
  },
  rule: {
    tex: String.raw`c_g = c - \lambda\,\frac{dc}{d\lambda}, \quad \lambda = 3\ \text{cm}`,
    symbols: [GROUP, CREST, WAVE],
  },
  through: {
    tex: String.raw`\frac{s}{s_g} = \frac{c}{c_g} = 2`,
    symbols: [
      { tex: "s", key: "groupwave_s", unit: "m" },
      { tex: "s_g", key: "groupwave_sg", unit: "m" },
      CREST,
      GROUP,
    ],
  },
});
