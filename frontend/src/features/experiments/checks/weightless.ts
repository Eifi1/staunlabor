import { exhibitChecks } from "../check-types";
import cases from "./weightless.json";

export const CHECKS = exhibitChecks(cases, {
  ladder: {
    tex: String.raw`\frac{g(h)}{g(0)} = \left(\frac{R}{R + h}\right)^2`,
    symbols: [
      { tex: "g(h)/g(0)", key: "weightless_share" },
      { tex: "R", key: "weightless_R", unit: "m" },
      { tex: "h", key: "weightless_h", unit: "m" },
    ],
  },
  lift: {
    tex: String.raw`\frac{N}{N_0} = 1 + \frac{b}{g}`,
    symbols: [
      { tex: "N/N_0", key: "weightless_ratio" },
      { tex: "b", key: "weightless_up", unit: "m/s²" },
      { tex: "g", key: "weightless_g", unit: "m/s²" },
    ],
  },
  shaft: {
    tex: String.raw`s_1 = \frac{s}{t^2}\cdot(1\ \text{s})^2`,
    symbols: [
      { tex: "s_1", key: "weightless_s1", unit: "m" },
      { tex: "s", key: "weightless_s", unit: "m" },
      { tex: "t", key: "weightless_t", unit: "s" },
    ],
  },
  arc: {
    tex: String.raw`T = \frac{2\,w}{g}`,
    symbols: [
      { tex: "T", key: "weightless_T", unit: "s" },
      { tex: "w", key: "weightless_w", unit: "m/s" },
      { tex: "g", key: "weightless_g", unit: "m/s²" },
    ],
  },
  lap: {
    tex: String.raw`P = 2\pi\sqrt{\frac{(R + h)^3}{GM}}`,
    symbols: [
      { tex: "P", key: "weightless_P", unit: "s" },
      { tex: "R", key: "weightless_R", unit: "m" },
      { tex: "h", key: "weightless_h", unit: "m" },
      { tex: "GM", key: "weightless_GM", unit: "m³/s²" },
    ],
  },
  rest: {
    tex: String.raw`\frac{a_\text{r}}{g_0} = \frac{3\,n^2\,z}{g_0}, \qquad n = \frac{2\pi}{P}`,
    symbols: [
      { tex: String.raw`a_\text{r}/g_0`, key: "weightless_rest" },
      { tex: "n", key: "weightless_n", unit: "1/s" },
      { tex: "z", key: "weightless_z", unit: "m" },
      { tex: "P", key: "weightless_P", unit: "s" },
      { tex: "g_0", key: "weightless_g", unit: "m/s²" },
    ],
  },
});
