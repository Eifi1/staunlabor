import { exhibitChecks } from "../check-types";
import cases from "./feedbackhowl.json";

const TURN = { tex: String.raw`\tau`, key: "feedbackhowl_tau", unit: "s" };
const GAIN = { tex: "G", key: "feedbackhowl_G", unit: "dB" };
const RATE = { tex: "r", key: "feedbackhowl_r", unit: "dB/s" };
const LOGARITHM = { tex: String.raw`\lg`, key: "feedbackhowl_lg" };

export const CHECKS = exhibitChecks(cases, {
  spacing: {
    tex: String.raw`\Delta f = \frac{1}{\tau} = \frac{1}{0.010\ \mathrm{s}}`,
    symbols: [{ tex: String.raw`\Delta f`, key: "feedbackhowl_df", unit: "Hz" }, TURN],
  },
  growth: {
    tex: String.raw`r = \frac{G}{\tau} = \frac{0.5\ \mathrm{dB}}{0.010\ \mathrm{s}}`,
    symbols: [RATE, GAIN, TURN],
  },
  decay: {
    tex: String.raw`r = \frac{G}{\tau} = \frac{-3\ \mathrm{dB}}{0.015\ \mathrm{s}}`,
    symbols: [RATE, GAIN, TURN],
  },
  half_way: {
    tex: String.raw`\Delta G = 20 \lg \frac{d_2}{d_1} = 20 \lg 2`,
    symbols: [
      { tex: String.raw`\Delta G`, key: "feedbackhowl_dG", unit: "dB" },
      { tex: "d_1, d_2", key: "feedbackhowl_d", unit: "m" },
      LOGARITHM,
    ],
  },
  from_the_side: {
    tex: String.raw`\begin{aligned} R &= 20 \lg \frac{1 + \cos\theta}{2} \\ &= 20 \lg \tfrac{1}{2} \end{aligned}`,
    symbols: [
      { tex: "R", key: "feedbackhowl_R", unit: "dB" },
      { tex: String.raw`\theta`, key: "feedbackhowl_theta", unit: "°" },
      LOGARITHM,
    ],
  },
  turns: {
    tex: String.raw`10^{-60/20} \cdot \left(10^{0.5/20}\right)^k = 1`,
    symbols: [{ tex: "k", key: "feedbackhowl_k" }],
  },
});
