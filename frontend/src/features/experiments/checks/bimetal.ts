import { exhibitChecks } from "../check-types";
import cases from "./bimetal.json";

export const CHECKS = exhibitChecks(cases, {
  villarceau: {
    tex: String.raw`\frac{1}{R} = \frac{3}{2a}\,\frac{(\alpha_2 - \alpha_1)(T - T_0)}{h}, \qquad a = 1 + \frac{(E_1 h_1^2 - E_2 h_2^2)^2}{4\,E_1 h_1\,E_2 h_2\,h^2}`,
    symbols: [
      { tex: "R", key: "bimetal_R", unit: "m" },
      { tex: String.raw`\alpha_1, \alpha_2`, key: "bimetal_alpha", unit: "1/K" },
      { tex: "T, T_0", key: "bimetal_T", unit: "°C" },
      { tex: "h", key: "bimetal_h", unit: "m" },
      { tex: "h_1, h_2", key: "bimetal_h12", unit: "m" },
      { tex: "E_1, E_2", key: "bimetal_E", unit: "Pa" },
      { tex: "a", key: "bimetal_a" },
    ],
  },
  timoshenko: {
    tex: String.raw`\kappa h = \frac{6\,\Delta\varepsilon\,(1 + m)^2}{3(1 + m)^2 + (1 + mn)\big(m^2 + \frac{1}{mn}\big)}`,
    symbols: [
      { tex: String.raw`\kappa`, key: "bimetal_kappa", unit: "1/m" },
      { tex: "h", key: "bimetal_h", unit: "m" },
      { tex: String.raw`\Delta\varepsilon`, key: "bimetal_deps" },
      { tex: "m", key: "bimetal_m" },
      { tex: "n", key: "bimetal_n" },
    ],
  },
  best: {
    tex: String.raw`\frac{E_1 t_1^2}{E_2 t_2^2} = 1 \quad\Rightarrow\quad a = 1,\ \ \kappa = \frac{3\,\Delta\varepsilon}{2h}`,
    symbols: [
      { tex: "E_1, E_2", key: "bimetal_E", unit: "Pa" },
      { tex: "t_1, t_2", key: "bimetal_t12", unit: "m" },
      { tex: "a", key: "bimetal_a" },
      { tex: String.raw`\kappa`, key: "bimetal_kappa", unit: "1/m" },
      { tex: String.raw`\Delta\varepsilon`, key: "bimetal_deps" },
      { tex: "h", key: "bimetal_h", unit: "m" },
    ],
  },
  tip: {
    tex: String.raw`w(0) = w'(0) = 0,\ \ w'' = \frac{1}{R} \quad\Rightarrow\quad y_L = R - R\cos\frac{L}{R}`,
    symbols: [
      { tex: "w", key: "bimetal_w", unit: "m" },
      { tex: "R", key: "bimetal_R", unit: "m" },
      { tex: "y_L", key: "bimetal_y", unit: "mm" },
      { tex: "L", key: "bimetal_L", unit: "m" },
    ],
  },
  contact: {
    tex: String.raw`R_s - R_s\cos\frac{L}{R_s} = g, \qquad T_s = T_0 + \frac{1/R_s}{\kappa_1}`,
    symbols: [
      { tex: "R_s", key: "bimetal_Rs", unit: "m" },
      { tex: "L", key: "bimetal_L", unit: "m" },
      { tex: "g", key: "bimetal_g", unit: "mm" },
      { tex: "T_s", key: "bimetal_Ts", unit: "°C" },
      { tex: "T_0", key: "bimetal_T", unit: "°C" },
      { tex: String.raw`\kappa_1`, key: "bimetal_kappa1", unit: "1/(m·K)" },
    ],
  },
  coil: {
    tex: String.raw`\varphi = \frac{L}{R} = \kappa\,L`,
    symbols: [
      { tex: String.raw`\varphi`, key: "bimetal_phi", unit: "°" },
      { tex: "L", key: "bimetal_L", unit: "m" },
      { tex: "R", key: "bimetal_R", unit: "m" },
      { tex: String.raw`\kappa`, key: "bimetal_kappa", unit: "1/m" },
    ],
  },
});
