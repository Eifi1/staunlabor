import { exhibitChecks } from "../check-types";
import cases from "./tree.json";

export const CHECKS = exhibitChecks(cases, {
  pore: {
    tex: String.raw`z_{\max} = \frac{4\,\gamma\,\cos\theta}{D}`,
    symbols: [
      { tex: String.raw`z_{\max}`, key: "tree_zmax", unit: "Pa" },
      { tex: String.raw`\gamma`, key: "tree_gamma", unit: "N/m" },
      { tex: String.raw`\theta`, key: "tree_theta", unit: "°" },
      { tex: "D", key: "tree_D", unit: "m" },
    ],
  },
  ten_metres: {
    tex: String.raw`z = \rho\,g\,h`,
    symbols: [
      { tex: "z", key: "tree_z", unit: "Pa" },
      { tex: String.raw`\rho`, key: "tree_rho", unit: "kg/m³" },
      { tex: "g", key: "tree_g", unit: "m/s²" },
      { tex: "h", key: "tree_h", unit: "m" },
    ],
  },
  predawn: {
    tex: String.raw`\frac{\Delta z}{\Delta h} = \rho\,g`,
    symbols: [
      { tex: String.raw`\Delta z`, key: "tree_dz", unit: "Pa" },
      { tex: String.raw`\Delta h`, key: "tree_dh", unit: "m" },
      { tex: String.raw`\rho`, key: "tree_rho", unit: "kg/m³" },
      { tex: "g", key: "tree_g", unit: "m/s²" },
    ],
  },
  foot: {
    tex: String.raw`D_F = \alpha\left(\frac{H}{L_0}\right)^{\beta}`,
    symbols: [
      { tex: "D_F", key: "tree_DF", unit: "µm" },
      { tex: String.raw`\alpha`, key: "tree_alpha", unit: "µm" },
      { tex: "H", key: "tree_H", unit: "m" },
      { tex: "L_0", key: "tree_L0", unit: "m" },
      { tex: String.raw`\beta`, key: "tree_beta" },
    ],
  },
  noon: {
    tex: String.raw`z = z_B + \rho\,g\,H + z_R`,
    symbols: [
      { tex: "z", key: "tree_z", unit: "Pa" },
      { tex: "z_B", key: "tree_zB", unit: "Pa" },
      { tex: String.raw`\rho`, key: "tree_rho", unit: "kg/m³" },
      { tex: "g", key: "tree_g", unit: "m/s²" },
      { tex: "H", key: "tree_H", unit: "m" },
      { tex: "z_R", key: "tree_zR", unit: "Pa" },
    ],
  },
  limit: {
    tex: String.raw`z_B + \rho\,g\,h_{\max} + z_R(h_{\max}) = 19\ \text{bar}`,
    symbols: [
      { tex: "z_B", key: "tree_zB", unit: "Pa" },
      { tex: String.raw`\rho`, key: "tree_rho", unit: "kg/m³" },
      { tex: "g", key: "tree_g", unit: "m/s²" },
      { tex: String.raw`h_{\max}`, key: "tree_hmax", unit: "m" },
      { tex: "z_R", key: "tree_zR", unit: "Pa" },
    ],
  },
});
