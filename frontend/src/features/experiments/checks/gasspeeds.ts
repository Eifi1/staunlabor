import { exhibitChecks } from "../check-types";
import cases from "./gasspeeds.json";

const MEAN = { tex: String.raw`\bar v`, key: "gasspeeds_mean", unit: "m/s" };
const BOLTZMANN = { tex: "k", key: "gasspeeds_boltzmann", unit: "J/K" };
const TEMPERATURE = { tex: "T", key: "gasspeeds_temperature", unit: "K" };
const MOLECULE = { tex: "m", key: "gasspeeds_molecule", unit: "kg" };

export const CHECKS = exhibitChecks(cases, {
  nitrogen: {
    tex: String.raw`\bar v = \sqrt{\frac{8\,k\,T}{\pi\,m}} = 470\ \tfrac{\text{m}}{\text{s}}`,
    symbols: [MEAN, BOLTZMANN, TEMPERATURE, MOLECULE],
  },
  hydrogen: {
    tex: String.raw`\bar v = \sqrt{\frac{8\,k\,T}{\pi\,m}} = 1754\ \tfrac{\text{m}}{\text{s}}`,
    symbols: [MEAN, BOLTZMANN, TEMPERATURE, MOLECULE],
  },
  probable: {
    tex: String.raw`v_{\mathrm p} = \sqrt{\frac{2\,k\,T}{m}} = 422\ \tfrac{\text{m}}{\text{s}}`,
    symbols: [
      { tex: String.raw`v_{\mathrm p}`, key: "gasspeeds_probable", unit: "m/s" },
      BOLTZMANN,
      TEMPERATURE,
      MOLECULE,
    ],
  },
  path: {
    tex: String.raw`\ell = \frac{k\,T}{\sqrt 2\,\pi\,d^2\,p}`,
    symbols: [
      { tex: String.raw`\ell`, key: "gasspeeds_path", unit: "m" },
      BOLTZMANN,
      TEMPERATURE,
      { tex: "d", key: "gasspeeds_diameter", unit: "m" },
      { tex: "p", key: "gasspeeds_pressure", unit: "Pa" },
    ],
  },
  box: {
    tex: String.raw`\frac{\bar v}{v_{\mathrm q}} = \sqrt{\frac{8}{3\,\pi}} = 92.1\ \%`,
    symbols: [MEAN, { tex: String.raw`v_{\mathrm q}`, key: "gasspeeds_rms", unit: "m/s" }],
  },
  thrice: {
    tex: String.raw`\begin{gathered} P = \operatorname{erfc}(x) + \frac{2\,x}{\sqrt{\pi}}\, e^{-x^2} \\[4pt] x = 3 \cdot \frac{2}{\sqrt{\pi}} \end{gathered}`,
    symbols: [
      { tex: "P", key: "gasspeeds_share" },
      { tex: "x", key: "gasspeeds_ratio" },
    ],
  },
});
