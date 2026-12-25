import { exhibitChecks } from "../check-types";
import cases from "./launcher.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  contact: {
    tex: String.raw`v + r\omega = v_1,\quad v - r\omega = v_2 \;\Rightarrow\; \omega = \frac{v_1 - v_2}{2r}, \quad f = \frac{\omega}{2\pi}`,
    symbols: [
      { tex: "v", key: "launcher_v", unit: "m/s" },
      { tex: "r", key: "launcher_r", unit: "m" },
      { tex: String.raw`\omega`, key: "launcher_omega", unit: "1/s" },
      { tex: "v_1, v_2", key: "launcher_v12", unit: "m/s" },
      { tex: "f", key: "launcher_f", unit: "1/s" },
    ],
  },
  lift: {
    tex: String.raw`a_M = \frac{F_M}{m} = \frac{C_L\,\rho\,A\,v^2}{2m}, \quad C_L = 0.09 + 0.6\,S \;(S > 0.1), \quad S = \frac{r\omega}{v}`,
    symbols: [
      { tex: "a_M", key: "launcher_aM", unit: "m/s²" },
      { tex: "F_M", key: "launcher_FM", unit: "N" },
      { tex: "m", key: "launcher_m", unit: "kg" },
      { tex: "C_L", key: "launcher_CL" },
      { tex: String.raw`\rho`, key: "launcher_rho", unit: "kg/m³" },
      { tex: "A", key: "launcher_A", unit: "m²" },
      { tex: "v", key: "launcher_v", unit: "m/s" },
      { tex: "S", key: "launcher_S" },
      { tex: "r", key: "launcher_r", unit: "m" },
      { tex: String.raw`\omega`, key: "launcher_omega", unit: "1/s" },
    ],
  },
  drag: {
    tex: String.raw`a_D = \frac{F_D}{m} = \frac{C_D\,\rho\,A\,v^2}{2m}, \quad C_D = 0.346`,
    symbols: [
      { tex: "a_D", key: "launcher_aD", unit: "m/s²" },
      { tex: "F_D", key: "launcher_FD", unit: "N" },
      { tex: "m", key: "launcher_m", unit: "kg" },
      { tex: "C_D", key: "launcher_CD" },
      { tex: String.raw`\rho`, key: "launcher_rho", unit: "kg/m³" },
      { tex: "A", key: "launcher_A", unit: "m²" },
      { tex: "v", key: "launcher_v", unit: "m/s" },
    ],
  },
  table: {
    tex: String.raw`d = x_{\text{spin}}(55\ \text{ft}) - x_0(55\ \text{ft}) \approx 21\ \text{in}`,
    symbols: [
      { tex: "d", key: "launcher_d", unit: "cm" },
      { tex: String.raw`x_{\text{spin}}, x_0`, key: "launcher_x", unit: "m" },
    ],
  },
  vacuum: {
    tex: String.raw`d = \frac{v\cos\theta}{g}\Bigl(v\sin\theta + \sqrt{(v\sin\theta)^2 + 2g\,y_0}\Bigr)`,
    symbols: [
      { tex: "d", key: "launcher_range", unit: "m" },
      { tex: "v", key: "launcher_v", unit: "m/s" },
      { tex: String.raw`\theta`, key: "launcher_theta", unit: "°" },
      G,
      { tex: "y_0", key: "launcher_y0", unit: "m" },
    ],
  },
});
