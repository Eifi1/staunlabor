import { exhibitChecks } from "../check-types";
import cases from "./mask.json";

export const CHECKS = exhibitChecks(cases, {
  picture: {
    tex: String.raw`u = \frac{f\,z_t\sin\theta}{D + z_t\cos\theta}`,
    symbols: [
      { tex: "u", key: "mask_u", unit: "mm" },
      { tex: "f", key: "mask_f", unit: "m" },
      { tex: "z_t", key: "mask_zt", unit: "m" },
      { tex: String.raw`\theta`, key: "mask_theta", unit: "°" },
      { tex: "D", key: "mask_D", unit: "m" },
    ],
  },
  reversal: {
    tex: String.raw`u(-z,\ \theta) = x\cos\theta - (-z)\sin\theta = x\cos(-\theta) - z\sin(-\theta) = u(z,\ -\theta)`,
    symbols: [
      { tex: "u", key: "mask_u_far", unit: "m" },
      { tex: "x, z", key: "mask_xz", unit: "m" },
      { tex: String.raw`\theta`, key: "mask_theta", unit: "°" },
    ],
  },
  twice: {
    tex: String.raw`\varphi = 2\theta`,
    symbols: [
      { tex: String.raw`\varphi`, key: "mask_phi", unit: "°" },
      { tex: String.raw`\theta`, key: "mask_theta", unit: "°" },
    ],
  },
  perspective: {
    tex: String.raw`\varphi = \theta - \operatorname{atan2}(s, c) \approx 2\theta`,
    symbols: [
      { tex: String.raw`\varphi`, key: "mask_phi", unit: "°" },
      { tex: String.raw`\theta`, key: "mask_theta", unit: "°" },
      { tex: "c, s", key: "mask_cs" },
    ],
  },
  shading: {
    tex: String.raw`B' = (-n_x)L_x + (-n_y)L_y + n_zL_z = n_x(-L_x) + n_y(-L_y) + n_zL_z`,
    symbols: [
      { tex: "B'", key: "mask_B" },
      { tex: String.raw`n_x, n_y, n_z`, key: "mask_n" },
      { tex: String.raw`L_x, L_y, L_z`, key: "mask_L" },
    ],
  },
});
