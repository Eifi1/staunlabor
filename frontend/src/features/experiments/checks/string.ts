import { exhibitChecks } from "../check-types";
import cases from "./string.json";

export const CHECKS = exhibitChecks(cases, {
  fundamental: {
    tex: String.raw`f = \frac{v}{2L} = \frac{1}{2L}\sqrt{\frac{T}{\mu}}, \qquad v = \sqrt{\frac{T}{\mu}}`,
    symbols: [
      { tex: "f", key: "string_f", unit: "Hz" },
      { tex: "v", key: "string_v", unit: "m/s" },
      { tex: "L", key: "string_L", unit: "m" },
      { tex: "T", key: "string_T", unit: "N" },
      { tex: String.raw`\mu`, key: "string_mu", unit: "kg/m" },
    ],
  },
  third: {
    tex: String.raw`f_n = \frac{n}{2L}\sqrt{\frac{T}{\mu}}`,
    symbols: [
      { tex: "f_n", key: "string_fn", unit: "Hz" },
      { tex: "n", key: "string_n" },
      { tex: "L", key: "string_L", unit: "m" },
      { tex: "T", key: "string_T", unit: "N" },
      { tex: String.raw`\mu`, key: "string_mu", unit: "kg/m" },
    ],
  },
  pull: {
    tex: String.raw`T = \mu\left(\frac{2Lf}{n}\right)^2`,
    symbols: [
      { tex: "T", key: "string_T", unit: "N" },
      { tex: String.raw`\mu`, key: "string_mu", unit: "kg/m" },
      { tex: "L", key: "string_L", unit: "m" },
      { tex: "f", key: "string_drive", unit: "Hz" },
      { tex: "n", key: "string_n" },
    ],
  },
  loops: {
    tex: String.raw`N_{\text{nodes}} = n + 1, \qquad N_{\text{loops}} = n`,
    symbols: [
      { tex: String.raw`N_{\text{nodes}}`, key: "string_nodes" },
      { tex: String.raw`N_{\text{loops}}`, key: "string_loops" },
      { tex: "n", key: "string_n" },
    ],
  },
  speed: {
    tex: String.raw`v = \lambda f = 2\,d\,f, \qquad d = \frac{\lambda}{2}, \qquad v = \sqrt{\frac{T}{\mu}}`,
    symbols: [
      { tex: "v", key: "string_v", unit: "m/s" },
      { tex: String.raw`\lambda`, key: "string_lambda", unit: "m" },
      { tex: "f", key: "string_drive", unit: "Hz" },
      { tex: "d", key: "string_d", unit: "m" },
      { tex: "T", key: "string_T", unit: "N" },
      { tex: String.raw`\mu`, key: "string_mu", unit: "kg/m" },
    ],
  },
  settled: {
    tex: String.raw`Y(x) = A\,\frac{\sin\big(\kappa\,(L - x)\big)}{\sin(\kappa L)}, \qquad \kappa^2 = \left(\Omega^2 - i\gamma\Omega\right)\frac{\mu}{T}`,
    symbols: [
      { tex: "Y(x)", key: "string_Y", unit: "m" },
      { tex: "x", key: "string_x", unit: "m" },
      { tex: "A", key: "string_A", unit: "m" },
      { tex: String.raw`\kappa`, key: "string_kappa", unit: "1/m" },
      { tex: "L", key: "string_L", unit: "m" },
      { tex: String.raw`\Omega`, key: "string_Omega", unit: "1/s" },
      { tex: String.raw`\gamma`, key: "string_gamma", unit: "1/s" },
      { tex: String.raw`\mu`, key: "string_mu", unit: "kg/m" },
      { tex: "T", key: "string_T", unit: "N" },
    ],
  },
});
