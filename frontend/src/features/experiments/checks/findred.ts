import { exhibitChecks } from "../check-types";
import cases from "./findred.json";

export const CHECKS = exhibitChecks(cases, {
  half: {
    tex: String.raw`\frac{b}{b_{\text{L}}} = \frac{s/2}{s}`,
    symbols: [
      { tex: "b", key: "findred_b", unit: "ms" },
      { tex: String.raw`b_{\text{L}}`, key: "findred_bL", unit: "ms" },
      { tex: "s", key: "findred_s", unit: "ms" },
    ],
  },
  ratio: {
    tex: String.raw`\frac{b}{b_{\text{L}}} = \frac{28.7\ \text{ms}}{67.1\ \text{ms}}`,
    symbols: [
      { tex: "b", key: "findred_b", unit: "ms" },
      { tex: String.raw`b_{\text{L}}`, key: "findred_bL", unit: "ms" },
    ],
  },
  guided: {
    tex: String.raw`\frac{b_{1/2}}{b} = \frac{s/4}{s/2}`,
    symbols: [
      { tex: "b_{1/2}", key: "findred_bhalf", unit: "ms" },
      { tex: "b", key: "findred_b", unit: "ms" },
      { tex: "s", key: "findred_s", unit: "ms" },
    ],
  },
  all_red: {
    tex: String.raw`\begin{aligned} t &= t_0 + s\,\frac{1 + c}{2} \\ &= 400\ \text{ms} + 60\ \text{ms}\cdot\frac{31}{2} \end{aligned}`,
    symbols: [
      { tex: "t", key: "findred_t", unit: "ms" },
      { tex: "t_0", key: "findred_t0", unit: "ms" },
      { tex: "s", key: "findred_s", unit: "ms" },
      { tex: "c", key: "findred_c" },
    ],
  },
  pops: {
    tex: String.raw`t = t_0 + s = 400\ \text{ms} + 60\ \text{ms}`,
    symbols: [
      { tex: "t", key: "findred_t", unit: "ms" },
      { tex: "t_0", key: "findred_t0", unit: "ms" },
      { tex: "s", key: "findred_s", unit: "ms" },
    ],
  },
  spread: {
    tex: String.raw`\begin{aligned} \sigma &= s\,\sqrt{\frac{c^2 - 1}{12}} \\ &= 60\ \text{ms}\cdot\sqrt{\frac{899}{12}} \end{aligned}`,
    symbols: [
      { tex: String.raw`\sigma`, key: "findred_sigma", unit: "ms" },
      { tex: "s", key: "findred_s", unit: "ms" },
      { tex: "c", key: "findred_c" },
    ],
  },
});
