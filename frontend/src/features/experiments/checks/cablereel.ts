import { exhibitChecks } from "../check-types";
import cases from "./cablereel.json";

const VOLTS = { tex: "U", key: "cablereel_U", unit: "V" };
const POWER = { tex: "P", key: "cablereel_P", unit: "W" };
const SHARE = {
  tex: String.raw`f = \frac{P_n}{P_0}`,
  symbols: [
    { tex: "f", key: "cablereel_f" },
    { tex: "P_n", key: "cablereel_Pn", unit: "W" },
    { tex: "P_0", key: "cablereel_P0", unit: "W" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  one: SHARE,
  three: SHARE,
  five: SHARE,
  coiled: {
    tex: String.raw`P = U\,I_6`,
    symbols: [POWER, VOLTS, { tex: "I_6", key: "cablereel_I6", unit: "A" }],
  },
  unrolled: {
    tex: String.raw`P = U\,I_0`,
    symbols: [POWER, VOLTS, { tex: "I_0", key: "cablereel_I0", unit: "A" }],
  },
  alone: {
    tex: String.raw`\begin{aligned} T &= T_\mathrm{L} + \frac{a}{b}\,(1 - e^{-b\,t}) \\ a &= \frac{q\,(1 + \alpha\,(T_\mathrm{L} - 20))}{C} \\ b &= \frac{2G/\pi - \alpha\,q}{C} \end{aligned}`,
    symbols: [
      { tex: "T", key: "cablereel_T", unit: "°C" },
      { tex: String.raw`T_\mathrm{L}`, key: "cablereel_TL", unit: "°C" },
      { tex: "a", key: "cablereel_a", unit: "K/s" },
      { tex: "b", key: "cablereel_b", unit: "1/s" },
      { tex: "t", key: "cablereel_t", unit: "s" },
      { tex: "q", key: "cablereel_q", unit: "W/m" },
      { tex: String.raw`\alpha`, key: "cablereel_alpha", unit: "1/K" },
      { tex: "G", key: "cablereel_G", unit: "W/(K·m)" },
      { tex: "C", key: "cablereel_C", unit: "J/(K·m)" },
    ],
  },
});
