import { exhibitChecks } from "../check-types";
import cases from "./bone.json";

export const CHECKS = exhibitChecks(cases, {
  air_heard: {
    tex: String.raw`p = \frac{\omega\,\rho_0\,U}{4\pi r}, \quad U = \pi a^2 v, \quad v = \frac{\omega\,d}{\sqrt{2}}, \qquad 20\log_{10}\frac{p}{20\ \mu\text{Pa}} = T_f`,
    symbols: [
      { tex: "p", key: "bone_p", unit: "Pa" },
      { tex: String.raw`\omega`, key: "bone_omega", unit: "1/s" },
      { tex: String.raw`\rho_0`, key: "bone_rho0", unit: "kg/m³" },
      { tex: "U", key: "bone_U", unit: "m³/s" },
      { tex: "r", key: "bone_r", unit: "m" },
      { tex: "a", key: "bone_a", unit: "m" },
      { tex: "v", key: "bone_v", unit: "m/s" },
      { tex: "d", key: "bone_d", unit: "m" },
      { tex: "T_f", key: "bone_Tf", unit: "dB" },
    ],
  },
  teeth_heard: {
    tex: String.raw`F = |Z|\,v, \quad 20\log_{10}\frac{F}{1\ \mu\text{N}} = \mathrm{RETFL}, \qquad d = \frac{\sqrt{2}\,v}{\omega}`,
    symbols: [
      { tex: "F", key: "bone_F", unit: "N" },
      { tex: "|Z|", key: "bone_Z", unit: "N·s/m" },
      { tex: "v", key: "bone_v", unit: "m/s" },
      { tex: String.raw`\mathrm{RETFL}`, key: "bone_retfl", unit: "dB" },
      { tex: "d", key: "bone_d", unit: "m" },
      { tex: String.raw`\omega`, key: "bone_omega", unit: "1/s" },
    ],
  },
  occlusion: {
    tex: String.raw`O(f) = 27.1\ \text{dB} + (4.7 - 27.1)\ \text{dB}\cdot\frac{\ln(f/250\ \text{Hz})}{\ln(2000/250)}`,
    symbols: [
      { tex: "O", key: "bone_O", unit: "dB" },
      { tex: "f", key: "bone_f", unit: "Hz" },
    ],
  },
  power: {
    tex: String.raw`W = \frac{Q^2 k^2 Z_0}{4\pi\,(1 + k^2 a^2)}, \quad Q = \pi a^2 v, \quad k = \frac{\omega}{c}`,
    symbols: [
      { tex: "W", key: "bone_W", unit: "W" },
      { tex: "Q", key: "bone_Q", unit: "m³/s" },
      { tex: "k", key: "bone_k", unit: "1/m" },
      { tex: "Z_0", key: "bone_Z0", unit: "Pa·s/m" },
      { tex: "a", key: "bone_a", unit: "m" },
      { tex: "v", key: "bone_v", unit: "m/s" },
      { tex: "c", key: "bone_c", unit: "m/s" },
    ],
  },
  air_water: {
    tex: String.raw`T = \frac{4\,Z_1 Z_2}{(Z_1 + Z_2)^2}`,
    symbols: [
      { tex: "T", key: "bone_T" },
      { tex: "Z_1, Z_2", key: "bone_Z12", unit: "Pa·s/m" },
    ],
  },
  steel_air: {
    tex: String.raw`T = \frac{4\,Z_1 Z_2}{(Z_1 + Z_2)^2}, \quad Z = \rho\,c`,
    symbols: [
      { tex: "T", key: "bone_T" },
      { tex: "Z_1, Z_2", key: "bone_Z12", unit: "Pa·s/m" },
      { tex: String.raw`\rho`, key: "bone_rho", unit: "kg/m³" },
      { tex: "c", key: "bone_c", unit: "m/s" },
    ],
  },
});
