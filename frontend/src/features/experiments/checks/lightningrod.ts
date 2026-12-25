import { exhibitChecks } from "../check-types";
import cases from "./lightningrod.json";

export const CHECKS = exhibitChecks(cases, {
  sag: {
    tex: String.raw`p = r - \sqrt{r^2 - \left(\tfrac{d}{2}\right)^2}`,
    symbols: [
      { tex: "p", key: "lightningrod_p", unit: "m" },
      { tex: "r", key: "lightningrod_r", unit: "m" },
      { tex: "d", key: "lightningrod_d", unit: "m" },
    ],
  },
  dense: {
    tex: String.raw`p = r - \sqrt{r^2 - \left(\tfrac{d}{2}\right)^2}`,
    symbols: [
      { tex: "p", key: "lightningrod_p", unit: "m" },
      { tex: "r", key: "lightningrod_r", unit: "m" },
      { tex: "d", key: "lightningrod_d", unit: "m" },
    ],
  },
  single: {
    tex: String.raw`\begin{aligned} H &= r - \Bigl[\, r^2 \\ &\quad - \bigl(A + \sqrt{2rh - h^2}\bigr)^2 \Bigr]^{1/2} \end{aligned}`,
    symbols: [
      { tex: "H", key: "lightningrod_H", unit: "m" },
      { tex: "r", key: "lightningrod_r", unit: "m" },
      { tex: "A", key: "lightningrod_A", unit: "m" },
      { tex: "h", key: "lightningrod_h", unit: "m" },
    ],
  },
  current: {
    tex: String.raw`r = 10\,I^{0.65}`,
    symbols: [
      { tex: "r", key: "lightningrod_r", unit: "m" },
      { tex: "I", key: "lightningrod_I", unit: "kA" },
    ],
  },
  catch: {
    tex: String.raw`b = B + 2h\sqrt{\frac{2r}{h} - 1}`,
    symbols: [
      { tex: "b", key: "lightningrod_b", unit: "m" },
      { tex: "B", key: "lightningrod_B", unit: "m" },
      { tex: "h", key: "lightningrod_h", unit: "m" },
      { tex: "r", key: "lightningrod_r", unit: "m" },
    ],
  },
  slip: {
    tex: String.raw`\begin{aligned} s &= \frac{B - 2\,a(t)}{B + 2\,a(T)} \\ a(t) &= t\,\sqrt{\frac{2r}{t} - 1} \end{aligned}`,
    symbols: [
      { tex: "s", key: "lightningrod_s" },
      { tex: "B", key: "lightningrod_B", unit: "m" },
      { tex: "a(t)", key: "lightningrod_a", unit: "m" },
      { tex: "t", key: "lightningrod_t", unit: "m" },
      { tex: "T", key: "lightningrod_T", unit: "m" },
      { tex: "r", key: "lightningrod_r", unit: "m" },
    ],
  },
});
