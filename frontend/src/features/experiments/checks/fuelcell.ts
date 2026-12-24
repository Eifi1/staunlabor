import { exhibitChecks } from "../check-types";
import cases from "./fuelcell.json";

export const CHECKS = exhibitChecks(cases, {
  ideal: {
    tex: String.raw`\frac{\Delta G}{\Delta H} = \frac{237.1}{285.8} = 0.83`,
    symbols: [
      { tex: String.raw`\Delta G`, key: "fuelcell_dG", unit: "kJ/mol" },
      { tex: String.raw`\Delta H`, key: "fuelcell_dH", unit: "kJ/mol" },
    ],
  },
  rule: {
    tex: String.raw`\eta = 0.675\,U`,
    symbols: [
      { tex: String.raw`\eta`, key: "fuelcell_eta" },
      { tex: "U", key: "fuelcell_U", unit: "V" },
    ],
  },
  six_tenths: {
    tex: String.raw`U(6.04\,\mathrm{A}) = 0.60\,\mathrm{V}`,
    symbols: [{ tex: "U", key: "fuelcell_U", unit: "V" }],
  },
  four_tenths: {
    tex: String.raw`U(14.78\,\mathrm{A}) = 0.40\,\mathrm{V}`,
    symbols: [{ tex: "U", key: "fuelcell_U", unit: "V" }],
  },
  peak: {
    tex: String.raw`P_{\max} = 0.23\,\frac{\mathrm{W}}{\mathrm{cm^2}} \cdot 25\,\mathrm{cm^2}`,
    symbols: [{ tex: String.raw`P_{\max}`, key: "fuelcell_P", unit: "W" }],
  },
  wheel: {
    tex: String.raw`\frac{\eta_\mathrm{B}}{\eta_\mathrm{H}} = 2.5`,
    symbols: [
      { tex: String.raw`\eta_\mathrm{B}`, key: "fuelcell_etaB" },
      { tex: String.raw`\eta_\mathrm{H}`, key: "fuelcell_etaH" },
    ],
  },
});
