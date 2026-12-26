import { exhibitChecks } from "../check-types";
import cases from "./bandgap.json";

const BETA = { tex: String.raw`\beta`, key: "bandgap_beta", unit: "eV" };
const GAP = { tex: "E_g", key: "bandgap_Eg", unit: "eV" };
const N = { tex: "N", key: "bandgap_N" };

export const CHECKS = exhibitChecks(cases, {
  six: {
    tex: String.raw`W = 2\cdot 1.802\,\beta`,
    symbols: [{ tex: "W", key: "bandgap_W", unit: "eV" }, BETA],
  },
  step: {
    tex: String.raw`\Delta E = 4\beta\,\sin\frac{\pi}{2(N + 1)}`,
    symbols: [{ tex: String.raw`\Delta E`, key: "bandgap_dE", unit: "eV" }, BETA, N],
  },
  left: {
    tex: String.raw`E_g = D - 2\cdot 2\beta`,
    symbols: [GAP, { tex: "D", key: "bandgap_D", unit: "eV" }, BETA],
  },
  silicon: {
    tex: String.raw`n \propto T^{3/2}\,e^{-E_g/2k_B T}`,
    symbols: [
      { tex: "n", key: "bandgap_n", unit: "1/cm³" },
      { tex: "T", key: "bandgap_T", unit: "K" },
      GAP,
      { tex: "k_B", key: "bandgap_kB", unit: "eV/K" },
    ],
  },
  warm: {
    tex: String.raw`q = e^{-\alpha\,\Delta T}\,\Big(\frac{T_2}{T_1}\Big)^{2.4}`,
    symbols: [
      { tex: "q", key: "bandgap_q" },
      { tex: String.raw`\alpha`, key: "bandgap_alpha", unit: "1/K" },
      { tex: String.raw`\Delta T`, key: "bandgap_dT", unit: "K" },
      { tex: String.raw`T_1,\ T_2`, key: "bandgap_T12", unit: "K" },
    ],
  },
  edge: {
    tex: String.raw`\lambda = \frac{hc}{E_g}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "bandgap_lambda", unit: "nm" },
      { tex: "h", key: "bandgap_h", unit: "eV·s" },
      { tex: "c", key: "bandgap_c", unit: "nm/s" },
      GAP,
    ],
  },
});
