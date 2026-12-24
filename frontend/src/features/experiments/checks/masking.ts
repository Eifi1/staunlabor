import { exhibitChecks } from "../check-types";
import cases from "./masking.json";

export const CHECKS = exhibitChecks(cases, {
  quiet: {
    tex: String.raw`T_q = 3.64 \cdot 0.1^{-0.8} - 6.5\,e^{-0.6\,(0.1 - 3.3)^2} + 10^{-3} \cdot 0.1^4 = 22.95\ \text{dB}`,
    symbols: [{ tex: "T_q", key: "masking_Tq", unit: "dB" }],
  },
  same: {
    tex: String.raw`T = P - 0.275\,z - 6.025\ \text{dB}`,
    symbols: [
      { tex: "T", key: "masking_T", unit: "dB" },
      { tex: "P", key: "masking_P", unit: "dB" },
      { tex: "z", key: "masking_z", unit: "Bark" },
    ],
  },
  above: {
    tex: String.raw`T = P - 0.275\,z - 6.025 + (0.15\,P - 17)\,\Delta z - 0.15\,P`,
    symbols: [
      { tex: "T", key: "masking_T", unit: "dB" },
      { tex: "P", key: "masking_P", unit: "dB" },
      { tex: "z", key: "masking_z", unit: "Bark" },
      { tex: String.raw`\Delta z`, key: "masking_dz", unit: "Bark" },
    ],
  },
  below: {
    tex: String.raw`T = P - 0.275\,z - 6.025 + 17\,\Delta z - 0.4\,P + 11`,
    symbols: [
      { tex: "T", key: "masking_T", unit: "dB" },
      { tex: "P", key: "masking_P", unit: "dB" },
      { tex: "z", key: "masking_z", unit: "Bark" },
      { tex: String.raw`\Delta z`, key: "masking_dz", unit: "Bark" },
    ],
  },
  cd: {
    tex: String.raw`R = 16 \cdot 44\,100\ \tfrac{1}{\text{s}} \cdot 2`,
    symbols: [{ tex: "R", key: "masking_R", unit: "kbit/s" }],
  },
  one_tone: {
    tex: String.raw`R = 2B \left\lceil \frac{P - T_{\min}}{6.02\ \text{dB}} \right\rceil`,
    symbols: [
      { tex: "R", key: "masking_R", unit: "kbit/s" },
      { tex: "B", key: "masking_B", unit: "Hz" },
      { tex: "P", key: "masking_P", unit: "dB" },
      { tex: String.raw`T_{\min}`, key: "masking_Tmin", unit: "dB" },
    ],
  },
});
