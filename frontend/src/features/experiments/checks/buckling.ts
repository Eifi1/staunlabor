import { exhibitChecks } from "../check-types";
import cases from "./buckling.json";

export const CHECKS = exhibitChecks(cases, {
  clamped_free: {
    tex: String.raw`F_c = \frac{\pi^2 E I}{(K L)^2}, \qquad K = 2.0, \qquad I = \frac{b\,h^3}{12}`,
    symbols: [
      { tex: "F_c", key: "buckling_force", unit: "N" },
      { tex: "E", key: "buckling_youngs", unit: "Pa" },
      { tex: "I", key: "buckling_moment", unit: "m⁴" },
      { tex: "K", key: "buckling_factor" },
      { tex: "L", key: "buckling_length", unit: "m" },
      { tex: "b", key: "buckling_width", unit: "m" },
      { tex: "h", key: "buckling_thickness", unit: "m" },
    ],
  },
  pinned_pinned: {
    tex: String.raw`F_c = \frac{\pi^2 E I}{(K L)^2}, \qquad K = 1.0, \qquad I = \frac{b\,h^3}{12}`,
    symbols: [
      { tex: "F_c", key: "buckling_force", unit: "N" },
      { tex: "E", key: "buckling_youngs", unit: "Pa" },
      { tex: "I", key: "buckling_moment", unit: "m⁴" },
      { tex: "K", key: "buckling_factor" },
      { tex: "L", key: "buckling_length", unit: "m" },
      { tex: "b", key: "buckling_width", unit: "m" },
      { tex: "h", key: "buckling_thickness", unit: "m" },
    ],
  },
  clamped_clamped: {
    tex: String.raw`F_c = \frac{\pi^2 E I}{(K L)^2}, \qquad K = 0.50, \qquad I = \frac{b\,h^3}{12}`,
    symbols: [
      { tex: "F_c", key: "buckling_force", unit: "N" },
      { tex: "E", key: "buckling_youngs", unit: "Pa" },
      { tex: "I", key: "buckling_moment", unit: "m⁴" },
      { tex: "K", key: "buckling_factor" },
      { tex: "L", key: "buckling_length", unit: "m" },
      { tex: "b", key: "buckling_width", unit: "m" },
      { tex: "h", key: "buckling_thickness", unit: "m" },
    ],
  },
  grid: {
    tex: String.raw`P_N = -E I\,\lambda_1, \qquad \lambda_1 = -\frac{4}{h^2}\sin^2\frac{\pi}{2(n + 1)}, \qquad h = \frac{L}{N}, \quad n = N - 1`,
    symbols: [
      { tex: "P_N", key: "buckling_grid_load", unit: "N" },
      { tex: String.raw`\lambda_1`, key: "buckling_eigen", unit: "1/m²" },
      { tex: "h", key: "buckling_spacing", unit: "m" },
      { tex: "n", key: "buckling_nodes" },
      { tex: "N", key: "buckling_pieces" },
      { tex: "E I", key: "buckling_stiffness", unit: "N·m²" },
      { tex: "L", key: "buckling_length", unit: "m" },
    ],
  },
  second_mode: {
    tex: String.raw`P_j = E I\,\frac{(2j - 1)^2\,\pi^2}{4 L^2}, \qquad \frac{P_2}{P_1} = \frac{3^2}{1^2} = 9`,
    symbols: [
      { tex: "P_j", key: "buckling_mode_load", unit: "N" },
      { tex: "j", key: "buckling_mode" },
      { tex: "E I", key: "buckling_stiffness", unit: "N·m²" },
      { tex: "L", key: "buckling_length", unit: "m" },
    ],
  },
  elastica: {
    tex: String.raw`L\sqrt{\frac{P}{E I}} = K(m), \qquad y = 2\sqrt{m}\,\frac{L}{K(m)}, \qquad m = \sin^2\frac{\theta}{2} = \frac{1}{2}`,
    symbols: [
      { tex: "P", key: "buckling_load", unit: "N" },
      { tex: "K(m)", key: "buckling_integral" },
      { tex: "m", key: "buckling_parameter" },
      { tex: "y", key: "buckling_reach", unit: "m" },
      { tex: String.raw`\theta`, key: "buckling_angle", unit: "°" },
      { tex: "E I", key: "buckling_stiffness", unit: "N·m²" },
      { tex: "L", key: "buckling_length", unit: "m" },
    ],
  },
});
