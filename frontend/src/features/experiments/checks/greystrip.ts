import { exhibitChecks } from "../check-types";
import cases from "./greystrip.json";

export const CHECKS = exhibitChecks(cases, {
  grey: {
    tex: String.raw`\begin{aligned} r &= 255 \bigl(1.055\,Y^{1/2.4} \\ &\qquad - 0.055\bigr) \\ Y &= \left(\tfrac{L + 16}{116}\right)^3 \end{aligned}`,
    symbols: [
      { tex: "r", key: "greystrip_r" },
      { tex: "Y", key: "greystrip_Y" },
      { tex: "L", key: "greystrip_L" },
    ],
  },
  plain: {
    tex: String.raw`\bar S = \frac{S_L + S_R}{2} = 3\,\%`,
    symbols: [
      { tex: String.raw`\bar S`, key: "greystrip_mean" },
      { tex: String.raw`S_L,\ S_R`, key: "greystrip_S" },
    ],
  },
  car: {
    tex: String.raw`\bar S = \frac{S_L + S_R}{2} = 14\,\%`,
    symbols: [
      { tex: String.raw`\bar S`, key: "greystrip_mean" },
      { tex: String.raw`S_L,\ S_R`, key: "greystrip_S" },
    ],
  },
  opposite: {
    tex: String.raw`h_s = h_G + 180^\circ`,
    symbols: [
      { tex: "h_s", key: "greystrip_hs" },
      { tex: "h_G", key: "greystrip_hG" },
    ],
  },
  mean: {
    tex: String.raw`E = \frac{\sigma}{\sqrt{n}}`,
    symbols: [
      { tex: "E", key: "greystrip_E" },
      { tex: String.raw`\sigma`, key: "greystrip_sigma" },
      { tex: "n", key: "greystrip_n" },
    ],
  },
  pale: {
    tex: String.raw`C_s = k \cdot q \cdot C_{\max}`,
    symbols: [
      { tex: "C_s", key: "greystrip_Cs" },
      { tex: "k", key: "greystrip_k" },
      { tex: "q", key: "greystrip_q" },
      { tex: String.raw`C_{\max}`, key: "greystrip_Cmax" },
    ],
  },
});
