import { exhibitChecks } from "../check-types";
import cases from "./bubbles.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  hadamard: {
    tex: String.raw`W_b = \frac{2}{3}\,\frac{R^2 g\,(\rho_0 - \rho_b)}{\mu_0}\,\frac{\mu_0 + \mu_b}{2\mu_0 + 3\mu_b}, \quad \rho_b = \frac{pM}{RT},\ \mu_b = 2.791 \cdot 10^{-7}\,T^{0.7355}`,
    symbols: [
      { tex: "W_b", key: "bubbles_W", unit: "m/s" },
      { tex: "R", key: "bubbles_R", unit: "m" },
      { tex: String.raw`\rho_0, \rho_b`, key: "bubbles_rho", unit: "kg/m³" },
      { tex: String.raw`\mu_0, \mu_b`, key: "bubbles_mu", unit: "Pa·s" },
      { tex: "p, M, R, T", key: "bubbles_air" },
      G,
    ],
  },
  stokes: {
    tex: String.raw`v = \frac{2}{9}\,\frac{\rho_p - \rho_f}{\mu}\,g\,R^2`,
    symbols: [
      { tex: "v", key: "bubbles_v", unit: "m/s" },
      { tex: String.raw`\rho_p, \rho_f`, key: "bubbles_rhopf", unit: "kg/m³" },
      { tex: String.raw`\mu`, key: "bubbles_muo", unit: "Pa·s" },
      { tex: "R", key: "bubbles_R", unit: "m" },
      G,
    ],
  },
  relaxation: {
    tex: String.raw`\frac{\mathrm{d}u_b}{\mathrm{d}t} + \frac{u_b}{\tau_b} = -2g, \qquad \tau_b = \frac{d_b^2}{24\,\nu}, \qquad u_b = u_\infty\left(1 - e^{-t/\tau_b}\right)`,
    symbols: [
      { tex: String.raw`\tau_b`, key: "bubbles_tau", unit: "s" },
      { tex: "d_b", key: "bubbles_d", unit: "m" },
      { tex: String.raw`\nu`, key: "bubbles_nu", unit: "m²/s" },
      { tex: String.raw`u_b, u_\infty`, key: "bubbles_ub", unit: "m/s" },
      { tex: "t", key: "bubbles_t", unit: "s" },
      G,
    ],
  },
  acrivos: {
    tex: String.raw`C_D = \frac{16}{Re}\left[1 + \frac{Re}{8} + \frac{We}{12}\right], \quad C_D\,\frac{\pi R^2 \rho u^2}{2} = (\rho - \rho_b)\,g\,\frac{4}{3}\pi R^3, \quad Re = \frac{\rho d u}{\mu},\ We = \frac{d u^2 \rho}{\sigma}`,
    symbols: [
      { tex: "C_D", key: "bubbles_CD" },
      { tex: "Re", key: "bubbles_Re" },
      { tex: "We", key: "bubbles_We" },
      { tex: "u", key: "bubbles_u", unit: "m/s" },
      { tex: "R, d", key: "bubbles_Rd", unit: "m" },
      { tex: String.raw`\rho, \rho_b`, key: "bubbles_rho", unit: "kg/m³" },
      { tex: String.raw`\mu`, key: "bubbles_muo", unit: "Pa·s" },
      { tex: String.raw`\sigma`, key: "bubbles_sigma", unit: "N/m" },
      G,
    ],
  },
  catch: {
    tex: String.raw`u_1 t - u_2\,(t - \Delta t) = \frac{d_1 + d_2}{2} \ \Rightarrow\ t = \frac{u_2 \Delta t - (d_1 + d_2)/2}{u_2 - u_1}`,
    symbols: [
      { tex: "t", key: "bubbles_tc", unit: "s" },
      { tex: "u_1, u_2", key: "bubbles_u12", unit: "m/s" },
      { tex: String.raw`\Delta t`, key: "bubbles_dt", unit: "s" },
      { tex: "d_1, d_2", key: "bubbles_d12", unit: "m" },
    ],
  },
  equal: {
    tex: String.raw`u_1 = u_2 = u \ \Rightarrow\ z_1 - z_2 - d = u\,\Delta t - d \quad \forall\, t`,
    symbols: [
      { tex: "u_1, u_2, u", key: "bubbles_u12", unit: "m/s" },
      { tex: "z_1, z_2", key: "bubbles_z", unit: "m" },
      { tex: "d", key: "bubbles_d", unit: "m" },
      { tex: String.raw`\Delta t`, key: "bubbles_dt", unit: "s" },
    ],
  },
});
