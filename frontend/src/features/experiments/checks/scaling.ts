import { exhibitChecks } from "../check-types";
import cases from "./scaling.json";

export const CHECKS = exhibitChecks(cases, {
  giant: {
    tex: String.raw`\frac{\sigma_2}{\sigma_1} = \frac{k^3}{k^2} = k, \qquad k = 10`,
    symbols: [
      { tex: String.raw`\sigma_1, \sigma_2`, key: "scaling_sigma", unit: "N/m²" },
      { tex: "k", key: "scaling_k" },
    ],
  },
  galileo: {
    tex: String.raw`\frac{d_2}{d_1} = \sqrt{\frac{M_2}{M_1}} = \sqrt{k^3}, \qquad k = 3`,
    symbols: [
      { tex: "d_1, d_2", key: "scaling_d", unit: "m" },
      { tex: "M_1, M_2", key: "scaling_M", unit: "kg" },
      { tex: "k", key: "scaling_k" },
    ],
  },
  bones: {
    tex: String.raw`\log_{10} M = 2.749\,\log_{10} C - 1.104 \quad\Rightarrow\quad \frac{C_2}{C_1} = \left(\frac{M_2}{M_1}\right)^{1/2.749}`,
    symbols: [
      { tex: "M, M_1, M_2", key: "scaling_BM" },
      { tex: "C, C_1, C_2", key: "scaling_C" },
    ],
  },
  cat: {
    tex: String.raw`B = 70\,M^{3/4}\ \mathrm{kcal/d}, \qquad \frac{B_2}{B_1} = \left(\frac{M_2}{M_1}\right)^{3/4} = 100^{3/4}`,
    symbols: [
      { tex: "B, B_1, B_2", key: "scaling_B", unit: "kcal/d" },
      { tex: "M, M_1, M_2", key: "scaling_M", unit: "kg" },
    ],
  },
  fit: {
    tex: String.raw`\log M = 1.83 + 0.756 \log W \pm 0.05`,
    symbols: [
      { tex: "M", key: "scaling_M_kleiber", unit: "kcal/d" },
      { tex: "W", key: "scaling_W", unit: "kg" },
    ],
  },
  upright: {
    tex: String.raw`\frac{s(300\ \mathrm{kg})}{s(0.04\ \mathrm{kg})} = \left(\frac{300}{0.04}\right)^{0.75 - 2/2.749} \approx 1, \qquad \left(\frac{300}{0.04}\right)^{0.75 - 0.72} = 1.31`,
    symbols: [
      { tex: "s", key: "scaling_s" },
      { tex: "0.75", key: "scaling_force" },
      { tex: "0.72", key: "scaling_area" },
    ],
  },
});
