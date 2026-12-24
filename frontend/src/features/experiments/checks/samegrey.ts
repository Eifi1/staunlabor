import { exhibitChecks } from "../check-types";
import cases from "./samegrey.json";

export const CHECKS = exhibitChecks(cases, {
  middle: {
    tex: String.raw`L^* = 116 \cdot \frac{33}{58} - 16`,
    symbols: [{ tex: "L^*", key: "samegrey_L" }],
  },
  gilchrist: {
    tex: String.raw`D = 10\,\Delta V = 10 \cdot 0.64`,
    symbols: [
      { tex: "D", key: "samegrey_D" },
      { tex: String.raw`\Delta V`, key: "samegrey_V" },
    ],
  },
  grounds: {
    tex: String.raw`D = \frac{w\,(1 - P)\,\Delta U}{1 - w\,P}, \qquad P = 0.6827^2`,
    symbols: [
      { tex: "D", key: "samegrey_D" },
      { tex: "w", key: "samegrey_w" },
      { tex: "P", key: "samegrey_P" },
      { tex: String.raw`\Delta U`, key: "samegrey_dU" },
    ],
  },
  stripes: {
    tex: String.raw`D = \frac{w\,(2A - 1 - P)\,\Delta U}{1 - w\,P}, \qquad P = 0.6827 \cdot 0.9545, \quad A = 0.6827 + 0.0027`,
    symbols: [
      { tex: "D", key: "samegrey_D" },
      { tex: "w", key: "samegrey_w" },
      { tex: "P", key: "samegrey_P" },
      { tex: String.raw`\Delta U`, key: "samegrey_dU" },
      { tex: "A", key: "samegrey_A" },
    ],
  },
  whole: {
    tex: String.raw`D = U_L - U_D`,
    symbols: [
      { tex: "D", key: "samegrey_D" },
      { tex: "U_L", key: "samegrey_UL" },
      { tex: "U_D", key: "samegrey_UD" },
    ],
  },
});
