import { exhibitChecks } from "../check-types";
import cases from "./quantumdot.json";

export const CHECKS = exhibitChecks(cases, {
  vial_blue: {
    tex: String.raw`D = 1.6122\!\cdot\!10^{-9}\lambda^4 - 2.6575\!\cdot\!10^{-6}\lambda^3 + 1.6242\!\cdot\!10^{-3}\lambda^2 - 0.4277\,\lambda + 41.57`,
    symbols: [
      { tex: "D", key: "quantumdot_D", unit: "nm" },
      { tex: String.raw`\lambda`, key: "quantumdot_lambda_abs", unit: "nm" },
    ],
  },
  vial_red: {
    tex: String.raw`D = 1.6122\!\cdot\!10^{-9}\lambda^4 - 2.6575\!\cdot\!10^{-6}\lambda^3 + 1.6242\!\cdot\!10^{-3}\lambda^2 - 0.4277\,\lambda + 41.57`,
    symbols: [
      { tex: "D", key: "quantumdot_D", unit: "nm" },
      { tex: String.raw`\lambda`, key: "quantumdot_lambda_abs", unit: "nm" },
    ],
  },
  sample_2007: {
    tex: String.raw`D = 1.6122\!\cdot\!10^{-9}\lambda^4 - 2.6575\!\cdot\!10^{-6}\lambda^3 + 1.6242\!\cdot\!10^{-3}\lambda^2 - 0.4277\,\lambda + 41.57`,
    symbols: [
      { tex: "D", key: "quantumdot_D", unit: "nm" },
      { tex: String.raw`\lambda`, key: "quantumdot_lambda_abs", unit: "nm" },
    ],
  },
  electron_level: {
    tex: String.raw`E_1 = \frac{h^2}{8\,m_e\,R^2}`,
    symbols: [
      { tex: "E_1", key: "quantumdot_E1", unit: "J" },
      { tex: "h", key: "quantumdot_h", unit: "J·s" },
      { tex: "m_e", key: "quantumdot_me", unit: "kg" },
      { tex: "R", key: "quantumdot_R", unit: "m" },
    ],
  },
  box_sum: {
    tex: String.raw`E = E_g + \frac{h^2}{8R^2}\left(\frac{1}{m_e} + \frac{1}{m_h}\right) - \frac{1.8\,e^2}{4\pi\varepsilon_0\varepsilon R}`,
    symbols: [
      { tex: "E", key: "quantumdot_E", unit: "J" },
      { tex: "E_g", key: "quantumdot_Eg", unit: "J" },
      { tex: "h", key: "quantumdot_h", unit: "J·s" },
      { tex: "R", key: "quantumdot_R", unit: "m" },
      { tex: "m_e", key: "quantumdot_me", unit: "kg" },
      { tex: "m_h", key: "quantumdot_mh", unit: "kg" },
      { tex: "e", key: "quantumdot_e", unit: "C" },
      { tex: String.raw`\varepsilon_0`, key: "quantumdot_eps0", unit: "F/m" },
      { tex: String.raw`\varepsilon`, key: "quantumdot_eps" },
    ],
  },
  atoms: {
    tex: String.raw`N = 2\,\frac{\pi}{6}\,\frac{D^3 \varrho\,N_A}{M}`,
    symbols: [
      { tex: "N", key: "quantumdot_N" },
      { tex: "D", key: "quantumdot_D", unit: "m" },
      { tex: String.raw`\varrho`, key: "quantumdot_rho", unit: "kg/m³" },
      { tex: "N_A", key: "quantumdot_NA", unit: "1/mol" },
      { tex: "M", key: "quantumdot_M", unit: "kg/mol" },
    ],
  },
});
