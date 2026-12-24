import { exhibitChecks } from "../check-types";
import cases from "./ring.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  lag: {
    tex: String.raw`\Delta\varphi = 90^\circ + \arctan\frac{\omega L_2}{R}`,
    symbols: [
      { tex: String.raw`\Delta\varphi`, key: "ring_lag", unit: "°" },
      { tex: String.raw`\omega`, key: "ring_omega", unit: "1/s" },
      { tex: "L_2", key: "ring_L2", unit: "H" },
      { tex: "R", key: "ring_R", unit: "Ω" },
    ],
  },
  push: {
    tex: String.raw`\langle F\rangle = I_1^2\,\frac{\omega^2 L_2\,M\,(-M')}{R^2 + \omega^2 L_2^2}, \qquad I_1 = \frac{U}{\left|Z_1 + \omega^2 M^2/Z_2\right|}`,
    symbols: [
      { tex: String.raw`\langle F\rangle`, key: "ring_F", unit: "N" },
      { tex: "I_1", key: "ring_I1", unit: "A" },
      { tex: String.raw`\omega`, key: "ring_omega", unit: "1/s" },
      { tex: "L_2", key: "ring_L2", unit: "H" },
      { tex: "M", key: "ring_M", unit: "H" },
      { tex: "M'", key: "ring_Mp", unit: "H/m" },
      { tex: "R", key: "ring_R", unit: "Ω" },
      { tex: "U", key: "ring_U", unit: "V" },
      { tex: "Z_1", key: "ring_Z1", unit: "Ω" },
      { tex: "Z_2", key: "ring_Z2", unit: "Ω" },
    ],
  },
  float: {
    tex: String.raw`\langle F\rangle(z_s) = m\,g, \qquad M(z) = k\sqrt{L_1 L_2}\;e^{-z/\ell}`,
    symbols: [
      { tex: "z_s", key: "ring_zs", unit: "cm" },
      { tex: "m", key: "ring_m", unit: "kg" },
      G,
      { tex: "k", key: "ring_k" },
      { tex: "L_1", key: "ring_L1", unit: "H" },
      { tex: String.raw`\ell`, key: "ring_ell", unit: "m" },
    ],
  },
  cold: {
    tex: String.raw`\frac{R_{293\,\mathrm{K}}}{R_{80\,\mathrm{K}}} = \frac{\rho_{293\,\mathrm{K}}}{\rho_{80\,\mathrm{K}}}`,
    symbols: [
      { tex: "R", key: "ring_R", unit: "Ω" },
      { tex: String.raw`\rho`, key: "ring_rho", unit: "Ω·m" },
    ],
  },
  slit: {
    tex: String.raw`I_2 = 0 \;\Rightarrow\; F = I_1\,I_2\,\frac{dM}{dz} = 0`,
    symbols: [
      { tex: "I_2", key: "ring_I2", unit: "A" },
      { tex: "F", key: "ring_Fi", unit: "N" },
    ],
  },
  energy: {
    tex: String.raw`\int U\,I_1\,dt = \int \left(R_1 I_1^2 + R\,I_2^2\right) dt + \Delta\!\left(\tfrac12 L_1 I_1^2 + M I_1 I_2 + \tfrac12 L_2 I_2^2\right) + \Delta\!\left(\tfrac12 m v^2 + m g z\right) + W`,
    symbols: [
      { tex: "U", key: "ring_mains", unit: "V" },
      { tex: "I_1, I_2", key: "ring_I12", unit: "A" },
      { tex: "t", key: "ring_t", unit: "s" },
      { tex: "R_1", key: "ring_R1", unit: "Ω" },
      { tex: "R", key: "ring_R", unit: "Ω" },
      { tex: "L_1, L_2", key: "ring_L12", unit: "H" },
      { tex: "M", key: "ring_M", unit: "H" },
      { tex: "m", key: "ring_m", unit: "kg" },
      { tex: "v", key: "ring_v", unit: "m/s" },
      G,
      { tex: "z", key: "ring_z", unit: "m" },
      { tex: "W", key: "ring_W", unit: "J" },
    ],
  },
});
