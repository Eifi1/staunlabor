import { exhibitChecks } from "../check-types";
import cases from "./teacup.json";

export const CHECKS = exhibitChecks(cases, {
  floor: {
    tex: String.raw`u = \bar u\left[1 - e^{-z/d}\cos\frac{z}{d}\right] - \bar v\,e^{-z/d}\sin\frac{z}{d}, \quad v = \bar u\,e^{-z/d}\sin\frac{z}{d} + \bar v\left[1 - e^{-z/d}\cos\frac{z}{d}\right], \quad d = \sqrt{\frac{2\nu_E}{f}}`,
    symbols: [
      { tex: "u, v", key: "teacup_uv", unit: "m/s" },
      { tex: String.raw`\bar u, \bar v`, key: "teacup_uvbar", unit: "m/s" },
      { tex: "z", key: "teacup_z", unit: "m" },
      { tex: "d", key: "teacup_d", unit: "m" },
      { tex: String.raw`\nu_E`, key: "teacup_nuE", unit: "m²/s" },
      { tex: "f", key: "teacup_f", unit: "1/s" },
    ],
  },
  parallel: {
    tex: String.raw`z = \pi\,d, \qquad d = \delta_\Omega = \sqrt{\frac{\nu}{\Omega}}`,
    symbols: [
      { tex: "z", key: "teacup_z", unit: "m" },
      { tex: String.raw`d = \delta_\Omega`, key: "teacup_d", unit: "m" },
      { tex: String.raw`\nu`, key: "teacup_nu", unit: "m²/s" },
      { tex: String.raw`\Omega`, key: "teacup_Omega", unit: "1/s" },
    ],
  },
  catch_up: {
    tex: String.raw`T = \sqrt{\frac{L^2}{\nu\,\Omega}}, \qquad L = H`,
    symbols: [
      { tex: "T", key: "teacup_T", unit: "s" },
      { tex: "L", key: "teacup_L", unit: "m" },
      { tex: "H", key: "teacup_H", unit: "m" },
      { tex: String.raw`\nu`, key: "teacup_nu", unit: "m²/s" },
      { tex: String.raw`\Omega`, key: "teacup_Omega", unit: "1/s" },
    ],
  },
  spin_down: {
    tex: String.raw`\frac{\Omega}{\Omega_0} = \left(1 + \frac{t}{t_E}\right)^{-2}, \qquad \frac{1}{t_E} = \tfrac12\,\varepsilon_0\,\Omega_0, \qquad \varepsilon_0 = \sqrt{\frac{\nu}{\Omega_0 W^2}}`,
    symbols: [
      { tex: String.raw`\Omega`, key: "teacup_Omega_t", unit: "1/s" },
      { tex: String.raw`\Omega_0`, key: "teacup_Omega0", unit: "1/s" },
      { tex: "t", key: "teacup_t", unit: "s" },
      { tex: "t_E", key: "teacup_tE", unit: "s" },
      { tex: String.raw`\varepsilon_0`, key: "teacup_eps0" },
      { tex: "W", key: "teacup_W", unit: "m" },
    ],
  },
  bodewadt: {
    tex: String.raw`w_\infty = H_\infty\,\sqrt{\nu\,\Omega}, \qquad H_\infty = 1.349`,
    symbols: [
      { tex: String.raw`w_\infty`, key: "teacup_winf", unit: "m/s" },
      { tex: String.raw`H_\infty`, key: "teacup_Hinf" },
      { tex: String.raw`\nu`, key: "teacup_nu", unit: "m²/s" },
      { tex: String.raw`\Omega`, key: "teacup_Omega", unit: "1/s" },
    ],
  },
  arrival: {
    tex: String.raw`\frac{dr}{dt} = -e^{-\zeta}\sin\zeta\left(\omega r - \frac{u_s}{m(\zeta)}\right), \quad \zeta = z_f\sqrt{\frac{\omega}{\nu}}, \quad m(\zeta) = \left|1 - e^{-(1+i)\zeta}\right|`,
    symbols: [
      { tex: "r", key: "teacup_r", unit: "m" },
      { tex: "t", key: "teacup_t", unit: "s" },
      { tex: String.raw`\omega`, key: "teacup_omega", unit: "1/s" },
      { tex: String.raw`\zeta`, key: "teacup_zeta" },
      { tex: "z_f", key: "teacup_zf", unit: "m" },
      { tex: String.raw`\nu`, key: "teacup_nu", unit: "m²/s" },
      { tex: "u_s", key: "teacup_us", unit: "m/s" },
      { tex: String.raw`m(\zeta)`, key: "teacup_m" },
    ],
  },
});
