import { exhibitChecks } from "../check-types";
import cases from "./hourglass.json";

export const CHECKS = exhibitChecks(cases, {
  landing: {
    tex: String.raw`t_1 = \frac{\sqrt{v_0^2 + 2\,g\,H} - v_0}{g}`,
    symbols: [
      { tex: "t_1", key: "hourglass_t1", unit: "s" },
      { tex: "v_0", key: "hourglass_v0", unit: "m/s" },
      { tex: "g", key: "hourglass_g", unit: "m/s²" },
      { tex: "H", key: "hourglass_H", unit: "m" },
    ],
  },
  steady: {
    tex: String.raw`\Delta N \approx \frac{2\,F^2}{\rho\,A}`,
    symbols: [
      { tex: String.raw`\Delta N`, key: "hourglass_dN", unit: "N" },
      { tex: "F", key: "hourglass_F", unit: "kg/s" },
      { tex: String.raw`\rho`, key: "hourglass_rho", unit: "kg/m³" },
      { tex: "A", key: "hourglass_A", unit: "m²" },
    ],
  },
  airborne: {
    tex: String.raw`m = \frac{F\,(u - v_0)}{g}`,
    symbols: [
      { tex: "m", key: "hourglass_m", unit: "kg" },
      { tex: "F", key: "hourglass_F", unit: "kg/s" },
      { tex: "u", key: "hourglass_u", unit: "m/s" },
      { tex: "v_0", key: "hourglass_v0", unit: "m/s" },
      { tex: "g", key: "hourglass_g", unit: "m/s²" },
    ],
  },
  measured: {
    tex: String.raw`\Delta N = F\,(w + h')`,
    symbols: [
      { tex: String.raw`\Delta N`, key: "hourglass_dN", unit: "N" },
      { tex: "F", key: "hourglass_F", unit: "kg/s" },
      { tex: "w", key: "hourglass_w", unit: "m/s" },
      { tex: "h'", key: "hourglass_h", unit: "m/s" },
    ],
  },
  lightest: {
    tex: String.raw`\Delta N = M\,\frac{\mathrm{d}^2 Z}{\mathrm{d}t^2}`,
    symbols: [
      { tex: String.raw`\Delta N`, key: "hourglass_dN", unit: "N" },
      { tex: "M", key: "hourglass_M", unit: "kg" },
      { tex: "Z", key: "hourglass_Z", unit: "m" },
    ],
  },
  bump: {
    tex: String.raw`\Delta N = M\,\frac{\mathrm{d}^2 Z}{\mathrm{d}t^2}`,
    symbols: [
      { tex: String.raw`\Delta N`, key: "hourglass_dN", unit: "N" },
      { tex: "M", key: "hourglass_M", unit: "kg" },
      { tex: "Z", key: "hourglass_Z", unit: "m" },
    ],
  },
});
