import { exhibitChecks } from "../check-types";
import cases from "./stm.json";

export const CHECKS = exhibitChecks(cases, {
  tenfold: {
    tex: String.raw`\frac{I(d)}{I(d + 0.1\,\mathrm{nm})} \approx 10`,
    symbols: [
      { tex: "I", key: "stm_current", unit: "nA" },
      { tex: "d", key: "stm_gap", unit: "nm" },
    ],
  },
  wall: {
    tex: String.raw`\frac{I(\delta)}{I(\delta + 1)} = e^{1.025\sqrt{\phi}} = e^{1.025 \cdot 2}`,
    symbols: [
      { tex: "I", key: "stm_current", unit: "nA" },
      { tex: String.raw`\delta`, key: "stm_gap", unit: "Å" },
      { tex: String.raw`\phi`, key: "stm_wall", unit: "eV" },
    ],
  },
  gap: {
    tex: String.raw`d = \frac{1}{2\kappa}\,\ln\frac{G_0\,U}{I}`,
    symbols: [
      { tex: "d", key: "stm_gap", unit: "nm" },
      { tex: String.raw`\kappa`, key: "stm_kappa", unit: "1/nm" },
      { tex: "G_0", key: "stm_quantum", unit: "1/Ω" },
      { tex: "U", key: "stm_voltage", unit: "V" },
      { tex: "I", key: "stm_current", unit: "A" },
    ],
  },
  atom: {
    tex: String.raw`\frac{I_A}{I_H} = e^{2\kappa\,c}`,
    symbols: [
      { tex: "I_A", key: "stm_over_atom", unit: "nA" },
      { tex: "I_H", key: "stm_over_hollow", unit: "nA" },
      { tex: String.raw`\kappa`, key: "stm_kappa", unit: "1/nm" },
      { tex: "c", key: "stm_swell", unit: "nm" },
    ],
  },
  layer: {
    tex: String.raw`\begin{aligned} \ell &= \frac{\sqrt{6}}{3}\,s, \quad s = \frac{a}{\sqrt{2}} \\ \frac{I_2}{I_1} &= e^{2\kappa\,\ell} \end{aligned}`,
    symbols: [
      { tex: String.raw`\ell`, key: "stm_layer", unit: "nm" },
      { tex: "s", key: "stm_spacing", unit: "nm" },
      { tex: "a", key: "stm_cell", unit: "nm" },
      { tex: "I_1", key: "stm_lower", unit: "nA" },
      { tex: "I_2", key: "stm_upper", unit: "nA" },
      { tex: String.raw`\kappa`, key: "stm_kappa", unit: "1/nm" },
    ],
  },
  settle: {
    tex: String.raw`\Delta_{n+1} = \Delta_n - 0.3\,\Delta_n`,
    symbols: [
      { tex: String.raw`\Delta_n`, key: "stm_off", unit: "nm" },
      { tex: "n", key: "stm_steps" },
    ],
  },
});
