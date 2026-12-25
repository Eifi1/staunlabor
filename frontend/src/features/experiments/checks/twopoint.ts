import { exhibitChecks } from "../check-types";
import cases from "./twopoint.json";

export const CHECKS = exhibitChecks(cases, {
  tip_density: {
    tex: String.raw`n = \frac{1}{s^2} = \frac{1}{(0.12\ \text{cm})^2}`,
    symbols: [
      { tex: "n", key: "twopoint_n", unit: "1/cm²" },
      { tex: "s", key: "twopoint_s", unit: "cm" },
    ],
  },
  palm_spacing: {
    tex: String.raw`s = \frac{1}{\sqrt{n}}`,
    symbols: [
      { tex: "s", key: "twopoint_s", unit: "mm" },
      { tex: "n", key: "twopoint_n", unit: "1/mm²" },
    ],
  },
  tip_gap: {
    tex: String.raw`d_2 = 2\,s = 2 \cdot 1.2\ \text{mm}`,
    symbols: [
      { tex: "d_2", key: "twopoint_d2", unit: "mm" },
      { tex: "s", key: "twopoint_s", unit: "mm" },
    ],
  },
  forearm_chance: {
    tex: String.raw`P = \frac{d}{s} - 1 = \frac{10}{6.35} - 1`,
    symbols: [
      { tex: "P", key: "twopoint_P" },
      { tex: "d", key: "twopoint_d", unit: "mm" },
      { tex: "s", key: "twopoint_s", unit: "mm" },
    ],
  },
  palms: {
    tex: String.raw`f = \frac{2 \cdot 16\,500}{228\,723}`,
    symbols: [{ tex: "f", key: "twopoint_f" }],
  },
  six_times: {
    tex: String.raw`q = \frac{33\,000/228\,723}{368/14\,994}`,
    symbols: [{ tex: "q", key: "twopoint_q" }],
  },
});
