import { exhibitChecks } from "../check-types";
import cases from "./linkage.json";

export const CHECKS = exhibitChecks(cases, {
  product: {
    tex: String.raw`\overline{OC}\cdot\overline{OP} = a^2 - b^2`,
    symbols: [
      { tex: String.raw`\overline{OC}`, key: "linkage_OC", unit: "cm" },
      { tex: String.raw`\overline{OP}`, key: "linkage_OP", unit: "cm" },
      { tex: "a", key: "linkage_a", unit: "cm" },
      { tex: "b", key: "linkage_b", unit: "cm" },
    ],
  },
  line: {
    tex: String.raw`d = \frac{a^2 - b^2}{2r}`,
    symbols: [
      { tex: "d", key: "linkage_d", unit: "cm" },
      { tex: "a", key: "linkage_a", unit: "cm" },
      { tex: "b", key: "linkage_b", unit: "cm" },
      { tex: "r", key: "linkage_r", unit: "cm" },
    ],
  },
  compass: {
    tex: String.raw`\rho = \frac{1}{2}\left(\frac{a^2 - b^2}{e - r} - \frac{a^2 - b^2}{e + r}\right)`,
    symbols: [
      { tex: String.raw`\rho`, key: "linkage_rho", unit: "cm" },
      { tex: "a", key: "linkage_a", unit: "cm" },
      { tex: "b", key: "linkage_b", unit: "cm" },
      { tex: "e", key: "linkage_e", unit: "cm" },
      { tex: "r", key: "linkage_r", unit: "cm" },
    ],
  },
  eight: {
    tex: String.raw`s^2 = R^2 - \left(\sqrt{R^2 + h^2} - h\right)^2`,
    symbols: [
      { tex: "s", key: "linkage_s", unit: "cm" },
      { tex: "R", key: "linkage_R", unit: "cm" },
      { tex: "h", key: "linkage_h", unit: "cm" },
    ],
  },
  fifth: {
    tex: String.raw`x \approx \frac{y^5}{4\,c\,R^3}`,
    symbols: [
      { tex: "x", key: "linkage_x", unit: "cm" },
      { tex: "y", key: "linkage_y", unit: "cm" },
      { tex: "c", key: "linkage_c", unit: "cm" },
      { tex: "R", key: "linkage_R", unit: "cm" },
    ],
  },
  stroke: {
    tex: String.raw`L = 2\sqrt{(a + b)^2 - d^2}`,
    symbols: [
      { tex: "L", key: "linkage_L", unit: "cm" },
      { tex: "a", key: "linkage_a", unit: "cm" },
      { tex: "b", key: "linkage_b", unit: "cm" },
      { tex: "d", key: "linkage_d", unit: "cm" },
    ],
  },
});
