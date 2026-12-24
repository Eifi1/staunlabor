import { exhibitChecks } from "../check-types";
import cases from "./fusion.json";

export const CHECKS = exhibitChecks(cases, {
  wait: {
    tex: String.raw`\tau = \frac{1}{n\,\langle\sigma v\rangle}`,
    symbols: [
      { tex: String.raw`\tau`, key: "fusion_tau", unit: "10⁹ a" },
      { tex: "n", key: "fusion_n", unit: "1/m³" },
      { tex: String.raw`\langle\sigma v\rangle`, key: "fusion_sv", unit: "m³/s" },
    ],
  },
  peak: {
    tex: String.raw`E_0 = 122 \left(\tfrac{1}{2}\,T_9^2\right)^{1/3}`,
    symbols: [
      { tex: "E_0", key: "fusion_E0", unit: "keV" },
      { tex: "T_9", key: "fusion_T9", unit: "10⁹ K" },
    ],
  },
  heat: {
    tex: String.raw`p = \tfrac{1}{2}\,n^2\,\langle\sigma v\rangle\,Q`,
    symbols: [
      { tex: "p", key: "fusion_p", unit: "W/m³" },
      { tex: "n", key: "fusion_n", unit: "1/m³" },
      { tex: String.raw`\langle\sigma v\rangle`, key: "fusion_sv", unit: "m³/s" },
      { tex: "Q", key: "fusion_Q", unit: "J" },
    ],
  },
  steep: {
    tex: String.raw`p \propto T^{\nu}\,, \qquad \nu = \frac{1}{3}\left(\frac{33.7}{(1000\,T_9)^{1/3}} - 2\right)`,
    symbols: [
      { tex: "p", key: "fusion_p", unit: "W/m³" },
      { tex: String.raw`\nu`, key: "fusion_nu" },
      { tex: "T_9", key: "fusion_T9", unit: "10⁹ K" },
    ],
  },
  edge: {
    tex: String.raw`p = \tfrac{1}{2}\,n^2\,\langle\sigma v\rangle\,Q`,
    symbols: [
      { tex: "p", key: "fusion_p", unit: "W/m³" },
      { tex: "n", key: "fusion_n", unit: "1/m³" },
      { tex: String.raw`\langle\sigma v\rangle`, key: "fusion_sv", unit: "m³/s" },
      { tex: "Q", key: "fusion_Q", unit: "J" },
    ],
  },
  top: {
    tex: String.raw`\lg A = \lg\!\left(\frac{2}{\sqrt{\pi}}\sqrt{x}\right) - x \lg e`,
    symbols: [
      { tex: "A", key: "fusion_log" },
      { tex: "x", key: "fusion_x" },
    ],
  },
});
