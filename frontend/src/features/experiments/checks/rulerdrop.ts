import { exhibitChecks } from "../check-types";
import cases from "./rulerdrop.json";

export const CHECKS = exhibitChecks(cases, {
  students: {
    tex: String.raw`\begin{aligned} t &= \sqrt{\frac{2s}{g}} \\ &= \sqrt{\frac{2\cdot 0.200\ \text{m}}{9.80665\ \text{m/s}^2}} \end{aligned}`,
    symbols: [
      { tex: "t", key: "rulerdrop_t", unit: "ms" },
      { tex: "s", key: "rulerdrop_s", unit: "m" },
      { tex: "g", key: "rulerdrop_g", unit: "m/s²" },
    ],
  },
  moon: {
    tex: String.raw`\frac{s_{\text{M}}}{s} = \frac{g_{\text{M}}}{g}`,
    symbols: [
      { tex: String.raw`s_{\text{M}}`, key: "rulerdrop_smoon", unit: "m" },
      { tex: "s", key: "rulerdrop_s", unit: "m" },
      { tex: String.raw`g_{\text{M}}`, key: "rulerdrop_gmoon", unit: "m/s²" },
      { tex: "g", key: "rulerdrop_g", unit: "m/s²" },
    ],
  },
  note: {
    tex: String.raw`t_{\text{N}} = \sqrt{\frac{L}{g}} = \sqrt{\frac{0.137\ \text{m}}{9.80665\ \text{m/s}^2}}`,
    symbols: [
      { tex: String.raw`t_{\text{N}}`, key: "rulerdrop_tnote", unit: "ms" },
      { tex: "L", key: "rulerdrop_L", unit: "m" },
      { tex: "g", key: "rulerdrop_g", unit: "m/s²" },
    ],
  },
  moon_note: {
    tex: String.raw`t_{\text{N}} = \sqrt{\frac{L}{g_{\text{M}}}} = \sqrt{\frac{0.137\ \text{m}}{1.622\ \text{m/s}^2}}`,
    symbols: [
      { tex: String.raw`t_{\text{N}}`, key: "rulerdrop_tnote", unit: "ms" },
      { tex: "L", key: "rulerdrop_L", unit: "m" },
      { tex: String.raw`g_{\text{M}}`, key: "rulerdrop_gmoon", unit: "m/s²" },
    ],
  },
  speed: {
    tex: String.raw`v = \sqrt{2\,g\,s}`,
    symbols: [
      { tex: "v", key: "rulerdrop_v", unit: "m/s" },
      { tex: "g", key: "rulerdrop_g", unit: "m/s²" },
      { tex: "s", key: "rulerdrop_s", unit: "m" },
    ],
  },
  whole: {
    tex: String.raw`\begin{aligned} t &= \sqrt{\frac{2s}{g}} \\ &= \sqrt{\frac{2\cdot 0.300\ \text{m}}{9.80665\ \text{m/s}^2}} \end{aligned}`,
    symbols: [
      { tex: "t", key: "rulerdrop_t", unit: "ms" },
      { tex: "s", key: "rulerdrop_s", unit: "m" },
      { tex: "g", key: "rulerdrop_g", unit: "m/s²" },
    ],
  },
});
