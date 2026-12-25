import { exhibitChecks } from "../check-types";
import cases from "./oximeter.json";

export const CHECKS = exhibitChecks(cases, {
  swing: {
    tex: String.raw`\ln\frac{I_0}{I} = 2.303\,\varepsilon\,c\,d`,
    symbols: [
      { tex: String.raw`\ln\frac{I_0}{I}`, key: "oximeter_dip" },
      { tex: String.raw`\varepsilon`, key: "oximeter_eps", unit: "l/(mol·cm)" },
      { tex: "c", key: "oximeter_c", unit: "mol/l" },
      { tex: "d", key: "oximeter_d", unit: "cm" },
    ],
  },
  full: {
    tex: String.raw`R(S = 1) \approx 0.4`,
    symbols: [
      { tex: "R", key: "oximeter_R" },
      { tex: "S", key: "oximeter_S" },
    ],
  },
  even: {
    tex: String.raw`S \approx 1.08 - 0.23\,R`,
    symbols: [
      { tex: "S", key: "oximeter_S" },
      { tex: "R", key: "oximeter_R" },
    ],
  },
  dark: {
    tex: String.raw`S_p = 1.10 - 0.25\,R`,
    symbols: [
      { tex: "S_p", key: "oximeter_Sp" },
      { tex: "R", key: "oximeter_R" },
    ],
  },
  law: {
    tex: String.raw`S_p = \frac{\varepsilon_{0,660} - R\,\varepsilon_{0,940}}{\varepsilon_{0,660} - \varepsilon_{\mathrm{O_2},660} + R\,(\varepsilon_{\mathrm{O_2},940} - \varepsilon_{0,940})}`,
    symbols: [
      { tex: "S_p", key: "oximeter_Sp" },
      { tex: "R", key: "oximeter_R" },
      { tex: String.raw`\varepsilon_{\mathrm{O_2}}`, key: "oximeter_epsO2", unit: "l/(mol·cm)" },
      { tex: String.raw`\varepsilon_{0}`, key: "oximeter_eps0", unit: "l/(mol·cm)" },
    ],
  },
  veins: {
    tex: String.raw`S_b = S - 0.25\,v\,, \qquad S_p = 1.10 - 0.25\,R(S_b)`,
    symbols: [
      { tex: "S_b", key: "oximeter_Sb" },
      { tex: "S", key: "oximeter_S" },
      { tex: "v", key: "oximeter_v" },
      { tex: "S_p", key: "oximeter_Sp" },
      { tex: "R", key: "oximeter_R" },
    ],
  },
});
