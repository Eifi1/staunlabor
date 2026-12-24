import { exhibitChecks } from "../check-types";
import cases from "./shielding.json";

export const CHECKS = exhibitChecks(cases, {
  lead: {
    tex: String.raw`x_{1/2} = \frac{\ln 2}{\mu}`,
    symbols: [
      { tex: "x_{1/2}", key: "shielding_half", unit: "mm" },
      { tex: String.raw`\mu`, key: "shielding_mu", unit: "1/mm" },
    ],
  },
  air: {
    tex: String.raw`R_{20} = R_{15}\,\frac{\varrho_{15}}{\varrho_{20}}`,
    symbols: [
      { tex: "R_{20}", key: "shielding_R20", unit: "mm" },
      { tex: "R_{15}", key: "shielding_R15" },
      { tex: String.raw`\varrho_{15}`, key: "shielding_rho15" },
      { tex: String.raw`\varrho_{20}`, key: "shielding_rho20" },
    ],
  },
  foil: {
    tex: String.raw`R_{\mathrm{Al}} = R_{15}\,\frac{\varrho_{15}}{\varrho_{\mathrm{Al}}}\sqrt{\frac{A_{\mathrm{Al}}}{A_{\mathrm{air}}}}`,
    symbols: [
      { tex: String.raw`R_{\mathrm{Al}}`, key: "shielding_RAl", unit: "mm" },
      { tex: "R_{15}", key: "shielding_R15" },
      { tex: String.raw`\varrho_{15}`, key: "shielding_rho15" },
      { tex: String.raw`\varrho_{\mathrm{Al}}`, key: "shielding_rhoAl" },
      { tex: String.raw`A_{\mathrm{Al}}`, key: "shielding_AAl" },
      { tex: String.raw`A_{\mathrm{air}}`, key: "shielding_Aair" },
    ],
  },
  metal: {
    tex: String.raw`R = \frac{E\left(2.096\,\frac{Z}{A} - 0.471\right) + 0.700\,\frac{Z}{A} - 0.453}{\varrho_{\mathrm{Al}}}`,
    symbols: [
      { tex: "R", key: "shielding_RAl", unit: "cm" },
      { tex: "E", key: "shielding_E" },
      { tex: "Z/A", key: "shielding_ZA" },
      { tex: String.raw`\varrho_{\mathrm{Al}}`, key: "shielding_rhoAl" },
    ],
  },
  thin: {
    tex: String.raw`x_{1/2} = \frac{\ln 2}{k\,\varrho_{\mathrm{Al}}}`,
    symbols: [
      { tex: "x_{1/2}", key: "shielding_half", unit: "cm" },
      { tex: "k", key: "shielding_k" },
      { tex: String.raw`\varrho_{\mathrm{Al}}`, key: "shielding_rhoAl" },
    ],
  },
  ten: {
    tex: String.raw`\frac{N}{N_0} = \left(\frac{1}{2}\right)^{10}`,
    symbols: [
      { tex: "N", key: "shielding_N" },
      { tex: "N_0", key: "shielding_N0" },
    ],
  },
});
