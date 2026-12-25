import { exhibitChecks } from "../check-types";
import cases from "./ship.json";
import { G, T_PERIOD } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  metacentric_height: {
    tex: String.raw`GM = KB + \frac{I_t}{\nabla} - KG, \qquad KB = \frac{d}{2}, \qquad I_t = \frac{L\,b^3}{12}, \qquad \nabla = L\,b\,d = \frac{m}{\rho}`,
    symbols: [
      { tex: "GM", key: "ship_GM", unit: "m" },
      { tex: "KB", key: "ship_KB", unit: "m" },
      { tex: "I_t", key: "ship_It", unit: "m⁴" },
      { tex: String.raw`\nabla`, key: "ship_volume", unit: "m³" },
      { tex: "KG", key: "ship_KG", unit: "m" },
      { tex: "d", key: "ship_d", unit: "m" },
      { tex: "L", key: "ship_L", unit: "m" },
      { tex: "b", key: "ship_b", unit: "m" },
      { tex: "m", key: "ship_m", unit: "kg" },
      { tex: String.raw`\rho`, key: "ship_rho", unit: "kg/m³" },
    ],
  },
  wall_sided: {
    tex: String.raw`GZ_\varphi = GN_\varphi\,\sin\varphi, \qquad GN_\varphi = KB + \frac{I_t}{\nabla}\left(1 + \tfrac12\tan^2\varphi\right) - KG`,
    symbols: [
      { tex: String.raw`GZ_\varphi`, key: "ship_GZ", unit: "m" },
      { tex: String.raw`GN_\varphi`, key: "ship_GN", unit: "m" },
      { tex: String.raw`\varphi`, key: "ship_phi", unit: "°" },
      { tex: "KB", key: "ship_KB", unit: "m" },
      { tex: "I_t", key: "ship_It", unit: "m⁴" },
      { tex: String.raw`\nabla`, key: "ship_volume", unit: "m³" },
      { tex: "KG", key: "ship_KG", unit: "m" },
    ],
  },
  on_its_side: {
    tex: String.raw`GZ(90^\circ) = KB_{90} - KG = \tfrac12\,H - KG`,
    symbols: [
      { tex: "GZ", key: "ship_GZ", unit: "m" },
      { tex: "KB_{90}", key: "ship_KB90", unit: "m" },
      { tex: "H", key: "ship_H", unit: "m" },
      { tex: "KG", key: "ship_KG", unit: "m" },
    ],
  },
  roll_period: {
    tex: String.raw`T = 2\pi\sqrt{\frac{a_{44}^2 + k^2}{g\,GM}}, \qquad a_{44} = 0, \qquad k^2 = \frac{I}{m}`,
    symbols: [
      T_PERIOD,
      { tex: "a_{44}", key: "ship_a44", unit: "m" },
      { tex: "k", key: "ship_k", unit: "m" },
      G,
      { tex: "GM", key: "ship_GM", unit: "m" },
      { tex: "I", key: "ship_I", unit: "kg·m²" },
      { tex: "m", key: "ship_m", unit: "kg" },
    ],
  },
});
