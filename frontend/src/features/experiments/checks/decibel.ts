import { exhibitChecks } from "../check-types";
import cases from "./decibel.json";

export const CHECKS = exhibitChecks(cases, {
  one: {
    tex: String.raw`L = 10 \log_{10} \frac{6.37 \cdot 10^{-7}}{10^{-12}} = 58.04\ \text{dB}`,
    symbols: [{ tex: "L", key: "decibel_L", unit: "dB" }],
  },
  two: {
    tex: String.raw`\Delta L = 10 \log_{10} 2 = 3.01\ \text{dB}`,
    symbols: [{ tex: String.raw`\Delta L`, key: "decibel_dL", unit: "dB" }],
  },
  far: {
    tex: String.raw`\Delta L = -20 \log_{10} \frac{r_2}{r_1}`,
    symbols: [
      { tex: String.raw`\Delta L`, key: "decibel_dL", unit: "dB" },
      { tex: "r_1, r_2", key: "decibel_r12", unit: "m" },
    ],
  },
  ten: {
    tex: String.raw`k = 2^{\,\Delta L / D} = 2^{\,10/10} = 2`,
    symbols: [
      { tex: "k", key: "decibel_k" },
      { tex: String.raw`\Delta L`, key: "decibel_dL", unit: "dB" },
      { tex: "D", key: "decibel_D", unit: "dB" },
    ],
  },
  warren: {
    tex: String.raw`k = 2^{\,\Delta L / D} = 2^{\,-6/6} = \tfrac{1}{2}`,
    symbols: [
      { tex: "k", key: "decibel_k" },
      { tex: String.raw`\Delta L`, key: "decibel_dL", unit: "dB" },
      { tex: "D", key: "decibel_D", unit: "dB" },
    ],
  },
  eleventh: {
    tex: String.raw`\Delta L_{+1} = 10 \log_{10}\!\Big(1 + \frac{1}{n}\Big)`,
    symbols: [
      { tex: String.raw`\Delta L_{+1}`, key: "decibel_step", unit: "dB" },
      { tex: "n", key: "decibel_n" },
    ],
  },
});
