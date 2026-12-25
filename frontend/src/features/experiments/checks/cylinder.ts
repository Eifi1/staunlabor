import { exhibitChecks } from "../check-types";
import cases from "./cylinder.json";

export const CHECKS = exhibitChecks(cases, {
  corner: {
    tex: String.raw`C = E_1 + s\,u, \quad s = \frac{(u\cdot v)(v\cdot w) - (v\cdot v)(u\cdot w)}{(u\cdot u)(v\cdot v) - (u\cdot v)^2}, \quad u = A - E_1,\ v = B - E_2,\ w = E_1 - E_2`,
    symbols: [
      { tex: "C", key: "cylinder_C", unit: "m" },
      { tex: "E_1, E_2", key: "cylinder_E12", unit: "m" },
      { tex: "A, B", key: "cylinder_AB", unit: "m" },
      { tex: "s", key: "cylinder_s" },
      { tex: "u, v, w", key: "cylinder_uvw", unit: "m" },
    ],
  },
  front: {
    tex: String.raw`B_x = A_x\,\frac{B_z}{A_z}`,
    symbols: [
      { tex: "B_x", key: "cylinder_Bxy", unit: "m" },
      { tex: "A_x", key: "cylinder_Axy", unit: "m" },
      { tex: "B_z", key: "cylinder_Bz", unit: "m" },
      { tex: "A_z", key: "cylinder_Az", unit: "m" },
    ],
  },
  back: {
    tex: String.raw`B_y = A_y\,\frac{B_z}{A_z}`,
    symbols: [
      { tex: "B_y", key: "cylinder_Bxy", unit: "m" },
      { tex: "A_y", key: "cylinder_Axy", unit: "m" },
      { tex: "B_z", key: "cylinder_Bz", unit: "m" },
      { tex: "A_z", key: "cylinder_Az", unit: "m" },
    ],
  },
  harmonic: {
    tex: String.raw`\rho_v\,\frac{D + z}{D} = \rho_h\,\frac{D - z}{D} \ \Rightarrow\ r = \frac{2\,\rho_v\,\rho_h}{\rho_v + \rho_h}`,
    symbols: [
      { tex: "r", key: "cylinder_r", unit: "m" },
      { tex: String.raw`\rho_v, \rho_h`, key: "cylinder_rho", unit: "m" },
      { tex: "z, D", key: "cylinder_zD", unit: "m" },
    ],
  },
  side: {
    tex: String.raw`d_x = \cos\theta_y\,(\sin\theta_z\,y + \cos\theta_z\,x) - \sin\theta_y\,z, \qquad b_x = \frac{e_z}{d_z}\,d_x + e_x`,
    symbols: [
      { tex: "d_x, d_z", key: "cylinder_d", unit: "m" },
      { tex: "x, y, z", key: "cylinder_xyz", unit: "m" },
      { tex: String.raw`\theta_y, \theta_z`, key: "cylinder_theta", unit: "°" },
      { tex: "e_x, e_z", key: "cylinder_e", unit: "m" },
      { tex: "b_x", key: "cylinder_bx", unit: "m" },
    ],
  },
  length: {
    tex: String.raw`L = \int_0^{2\pi} \bigl|\mathbf{p}'(\varphi)\bigr|\,d\varphi = 8\int_0^{\pi/4} \sqrt{r^2 + r'^2 + z'^2}\;d\varphi`,
    symbols: [
      { tex: "L", key: "cylinder_L", unit: "m" },
      { tex: String.raw`\mathbf{p}`, key: "cylinder_p", unit: "m" },
      { tex: String.raw`\varphi`, key: "cylinder_phi", unit: "°" },
      { tex: "r, z", key: "cylinder_rz", unit: "m" },
    ],
  },
});
