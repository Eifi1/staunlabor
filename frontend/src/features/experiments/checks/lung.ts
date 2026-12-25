import { exhibitChecks } from "../check-types";
import cases from "./lung.json";

export const CHECKS = exhibitChecks(cases, {
  cheapest: {
    tex: String.raw`\frac{\mathrm d}{\mathrm dh}\left(\frac{1}{2h^4} + 4h^2\right) = 0 \ \Rightarrow\ h = \sqrt[3]{\tfrac12}`,
    symbols: [{ tex: "h", key: "lung_h" }],
  },
  ends: { tex: "n = 2^{23}", symbols: [{ tex: "n", key: "lung_n" }] },
  speed: {
    tex: String.raw`u = \frac{Q}{n\,\pi d^2/4}`,
    symbols: [
      { tex: "u", key: "lung_u", unit: "mm/s" },
      { tex: "Q", key: "lung_Q", unit: "mL/s" },
      { tex: "n", key: "lung_n" },
      { tex: "d", key: "lung_d", unit: "cm" },
    ],
  },
  balls: {
    tex: String.raw`S = N\,\pi\left(\frac{6v}{\pi}\right)^{2/3}`,
    symbols: [
      { tex: "S", key: "lung_S", unit: "m²" },
      { tex: "N", key: "lung_N" },
      { tex: "v", key: "lung_v", unit: "µm³" },
    ],
  },
  wide: {
    tex: String.raw`V = V_0 + W\sum_{z=1}^{23} 2^z\,h^{3z}`,
    symbols: [
      { tex: "V", key: "lung_V", unit: "L" },
      { tex: "V_0", key: "lung_V0", unit: "L" },
      { tex: "W", key: "lung_W", unit: "L" },
      { tex: "z", key: "lung_z" },
      { tex: "h", key: "lung_h" },
    ],
  },
  spreading: {
    tex: String.raw`\mathrm{Pe}_{17} = \frac{\mathrm{Pe}_1}{(2h)^{16}}, \qquad \mathrm{Pe}_1 = \frac{l_1 u_1}{D}`,
    symbols: [
      { tex: String.raw`\mathrm{Pe}`, key: "lung_Pe" },
      { tex: "h", key: "lung_h" },
      { tex: "l_1", key: "lung_l", unit: "cm" },
      { tex: "u_1", key: "lung_u", unit: "cm/s" },
      { tex: "D", key: "lung_D", unit: "cm²/s" },
    ],
  },
});
