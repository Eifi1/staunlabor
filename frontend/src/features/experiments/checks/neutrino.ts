import { exhibitChecks } from "../check-types";
import cases from "./neutrino.json";

export const CHECKS = exhibitChecks(cases, {
  crowd: {
    tex: String.raw`\Phi = \frac{2\,S}{Q - Q_\nu}`,
    symbols: [
      { tex: String.raw`\Phi`, key: "neutrino_Phi", unit: "1/(cm²·s)" },
      { tex: "S", key: "neutrino_S", unit: "W/cm²" },
      { tex: "Q", key: "neutrino_Q", unit: "J" },
      { tex: String.raw`Q_\nu`, key: "neutrino_Qnu", unit: "J" },
    ],
  },
  target: {
    tex: String.raw`\overline{\sigma_e} = \int \lambda(E)\,\sigma_e(E)\,\mathrm{d}E`,
    symbols: [
      { tex: String.raw`\overline{\sigma_e}`, key: "neutrino_sig", unit: "cm²" },
      { tex: String.raw`\lambda`, key: "neutrino_lam", unit: "1/MeV" },
      { tex: "E", key: "neutrino_E", unit: "MeV" },
      { tex: String.raw`\sigma_e`, key: "neutrino_sigE", unit: "cm²" },
    ],
  },
  tank: {
    tex: String.raw`R = \Phi_B\,N_e\,\overline{\sigma_e}\,t`,
    symbols: [
      { tex: "R", key: "neutrino_R" },
      { tex: String.raw`\Phi_B`, key: "neutrino_PhiB", unit: "1/(cm²·s)" },
      { tex: "N_e", key: "neutrino_Ne" },
      { tex: String.raw`\overline{\sigma_e}`, key: "neutrino_sig", unit: "cm²" },
      { tex: "t", key: "neutrino_t", unit: "s" },
    ],
  },
  seen: {
    tex: String.raw`R = \frac{22.5}{365.25}\sum_{i=1}^{23} r_i`,
    symbols: [
      { tex: "R", key: "neutrino_R" },
      { tex: "r_i", key: "neutrino_r" },
    ],
  },
  alike: {
    tex: String.raw`\Phi_a = a\,\Phi_B`,
    symbols: [
      { tex: String.raw`\Phi_a`, key: "neutrino_PhiA", unit: "1/(cm²·s)" },
      { tex: "a", key: "neutrino_a" },
      { tex: String.raw`\Phi_B`, key: "neutrino_PhiB", unit: "1/(cm²·s)" },
    ],
  },
  lead: {
    tex: String.raw`x_{1/2} = \frac{\ln 2}{n\,\sigma}`,
    symbols: [
      { tex: "x_{1/2}", key: "neutrino_x", unit: "cm" },
      { tex: "n", key: "neutrino_n", unit: "1/cm³" },
      { tex: String.raw`\sigma`, key: "neutrino_sigA", unit: "cm²" },
    ],
  },
});
