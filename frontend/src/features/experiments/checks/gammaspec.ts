import { exhibitChecks } from "../check-types";
import cases from "./gammaspec.json";

const WHOLE = {
  tex: String.raw`P = \frac{N_{\mathrm{p}}}{N}`,
  symbols: [
    { tex: "P", key: "gammaspec_P" },
    { tex: String.raw`N_{\mathrm{p}}`, key: "gammaspec_Np" },
    { tex: "N", key: "gammaspec_N" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  potassium: {
    tex: String.raw`E = E_{\mathrm{a}} - E_{\mathrm{b}}`,
    symbols: [
      { tex: "E", key: "gammaspec_E", unit: "keV" },
      { tex: String.raw`E_{\mathrm{a}}`, key: "gammaspec_Ea", unit: "keV" },
      { tex: String.raw`E_{\mathrm{b}}`, key: "gammaspec_Eb", unit: "keV" },
    ],
  },
  caesium_whole: WHOLE,
  cobalt_whole: WHOLE,
  germanium: {
    tex: String.raw`B = b\,\sqrt{E\,E_0}`,
    symbols: [
      { tex: "B", key: "gammaspec_B", unit: "keV" },
      { tex: "b", key: "gammaspec_b" },
      { tex: "E", key: "gammaspec_E", unit: "keV" },
      { tex: "E_0", key: "gammaspec_E0", unit: "keV" },
    ],
  },
  edge: {
    tex: String.raw`E_{\mathrm{K}} = E - \frac{E}{1 + 2E/(m_{\mathrm{e}}c^2)}`,
    symbols: [
      { tex: String.raw`E_{\mathrm{K}}`, key: "gammaspec_EK", unit: "keV" },
      { tex: "E", key: "gammaspec_E", unit: "keV" },
      { tex: String.raw`m_{\mathrm{e}}c^2`, key: "gammaspec_mc2", unit: "keV" },
    ],
  },
  caught: {
    tex: String.raw`\eta = \bigl\langle 1 - e^{-\varrho\,\mu\,s}\bigr\rangle`,
    symbols: [
      { tex: String.raw`\eta`, key: "gammaspec_eta" },
      { tex: String.raw`\varrho`, key: "gammaspec_rho", unit: "g/cm³" },
      { tex: String.raw`\mu`, key: "gammaspec_mu", unit: "cm²/g" },
      { tex: "s", key: "gammaspec_s", unit: "cm" },
    ],
  },
});
