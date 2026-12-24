import { exhibitChecks } from "../check-types";
import cases from "./unstir.json";

export const CHECKS = exhibitChecks(cases, {
  profile: {
    tex: String.raw`v_\theta = A\,r + \frac{B}{r}, \qquad A = \Omega_1\,\frac{\mu - \eta^2}{1 - \eta^2}, \qquad B = \Omega_1 R_1^2\,\frac{1 - \mu}{1 - \eta^2}, \qquad \mu = \frac{\Omega_2}{\Omega_1}, \qquad \eta = \frac{R_1}{R_2}`,
    symbols: [
      { tex: String.raw`v_\theta`, key: "unstir_speed", unit: "m/s" },
      { tex: "r", key: "unstir_radius", unit: "m" },
      { tex: String.raw`\Omega_1, \Omega_2`, key: "unstir_rates", unit: "1/s" },
      { tex: "R_1, R_2", key: "unstir_walls", unit: "m" },
      { tex: String.raw`\mu`, key: "unstir_mu" },
      { tex: String.raw`\eta`, key: "unstir_eta" },
    ],
  },
  reversal: {
    tex: String.raw`\Delta\varphi(r) = s(r)\,\Delta\alpha, \qquad \sum \Delta\alpha = 0 \;\Rightarrow\; \sum \Delta\varphi(r) = 0`,
    symbols: [
      { tex: String.raw`\Delta\varphi(r)`, key: "unstir_ring_turn", unit: "rad" },
      { tex: "s(r)", key: "unstir_share" },
      { tex: String.raw`\Delta\alpha`, key: "unstir_cylinder_turn", unit: "rad" },
    ],
  },
  reynolds: {
    tex: String.raw`\mathrm{Re} = \frac{\rho\,u\,L}{\mu}, \qquad u = \Omega_1 R_1, \qquad L = R_2 - R_1`,
    symbols: [
      { tex: String.raw`\mathrm{Re}`, key: "unstir_reynolds" },
      { tex: String.raw`\rho`, key: "unstir_density", unit: "kg/m³" },
      { tex: "u", key: "unstir_wall_speed", unit: "m/s" },
      { tex: "L", key: "unstir_gap", unit: "m" },
      { tex: String.raw`\mu`, key: "unstir_viscosity", unit: "Pa·s" },
    ],
  },
  taylor: {
    tex: String.raw`\mathrm{Ta} = -\frac{2A\,\Omega_1 R_2^4}{\nu^2}\,(1 - \eta)^4\,(1 + \mu), \qquad \mathrm{Ta}_c = 1708`,
    symbols: [
      { tex: String.raw`\mathrm{Ta}`, key: "unstir_taylor" },
      { tex: "A", key: "unstir_a", unit: "1/s" },
      { tex: String.raw`\Omega_1`, key: "unstir_inner_rate", unit: "1/s" },
      { tex: "R_2", key: "unstir_outer", unit: "m" },
      { tex: String.raw`\nu`, key: "unstir_kinematic", unit: "m²/s" },
      { tex: String.raw`\eta`, key: "unstir_eta" },
      { tex: String.raw`\mu`, key: "unstir_mu" },
    ],
  },
  wander: {
    tex: String.raw`\left\langle (x(t) - x_0)^2 \right\rangle = 2\,D\,t, \qquad D = \frac{k_\mathrm{B}\,T}{6\pi\,\eta\,r}`,
    symbols: [
      { tex: "x(t) - x_0", key: "unstir_displacement", unit: "m" },
      { tex: "D", key: "unstir_diffusivity", unit: "m²/s" },
      { tex: "t", key: "unstir_time", unit: "s" },
      { tex: String.raw`k_\mathrm{B}`, key: "unstir_boltzmann", unit: "J/K" },
      { tex: "T", key: "unstir_temperature", unit: "K" },
      { tex: String.raw`\eta`, key: "unstir_dynamic", unit: "Pa·s" },
      { tex: "r", key: "unstir_stokes_radius", unit: "m" },
    ],
  },
});
