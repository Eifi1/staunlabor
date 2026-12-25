import { exhibitChecks } from "../check-types";
import cases from "./quake.json";

export const CHECKS = exhibitChecks(cases, {
  eight: {
    tex: String.raw`\frac{d}{\Delta t} \approx 8\ \text{km/s}, \qquad \frac{d}{\Delta t} = \frac{v_P\,v_S}{v_P - v_S}, \quad v_P = 5.80\ \text{km/s}, \quad v_S = 3.36\ \text{km/s}`,
    symbols: [
      { tex: "d", key: "quake_d", unit: "km" },
      { tex: String.raw`\Delta t`, key: "quake_dt", unit: "s" },
      { tex: "v_P", key: "quake_vP", unit: "km/s" },
      { tex: "v_S", key: "quake_vS", unit: "km/s" },
    ],
  },
  straight_down: {
    tex: String.raw`\Delta t = h\left(\frac{1}{v_S} - \frac{1}{v_P}\right) = 4.0\ \text{s}, \qquad h = 33\ \text{km}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "quake_dt", unit: "s" },
      { tex: "h", key: "quake_h", unit: "km" },
      { tex: "v_P", key: "quake_vP", unit: "km/s" },
      { tex: "v_S", key: "quake_vS", unit: "km/s" },
    ],
  },
  richter_zero: {
    tex: String.raw`A_{\mathrm{WA}} = 2080 \cdot 10^{\,M_L - 1.11\log_{10} R - 0.00189\,R + 2.09}\ \text{nm} = 1\ \mu\text{m}, \qquad M_L = 0, \quad R = 100\ \text{km}`,
    symbols: [
      { tex: String.raw`A_{\mathrm{WA}}`, key: "quake_AWA", unit: "µm" },
      { tex: "M_L", key: "quake_ML" },
      { tex: "R", key: "quake_R", unit: "km" },
    ],
  },
  hundredfold: {
    tex: String.raw`\frac{A(M_L = 5)}{A(M_L = 3)} = 10^{\,5 - 3} = 100`,
    symbols: [
      { tex: "A", key: "quake_A", unit: "nm" },
      { tex: "M_L", key: "quake_ML" },
    ],
  },
  three_circles: {
    tex: String.raw`(x - x_i)^2 + (y - y_i)^2 = r_i^2, \qquad r_i = \Delta t_i\,\frac{v_P\,v_S}{v_P - v_S}, \quad i = 1, 2, 3`,
    symbols: [
      { tex: "x, y", key: "quake_xy", unit: "km" },
      { tex: "x_i, y_i", key: "quake_xiyi", unit: "km" },
      { tex: "r_i", key: "quake_ri", unit: "km" },
      { tex: String.raw`\Delta t_i`, key: "quake_dti", unit: "s" },
    ],
  },
  depth: {
    tex: String.raw`h = \sqrt{r_i^2 - d_i^2}`,
    symbols: [
      { tex: "h", key: "quake_h", unit: "km" },
      { tex: "r_i", key: "quake_ri", unit: "km" },
      { tex: "d_i", key: "quake_di", unit: "km" },
    ],
  },
});
