import { exhibitChecks } from "../check-types";
import cases from "./spin.json";

export const CHECKS = exhibitChecks(cases, {
  split: {
    tex: String.raw`\Delta z = \frac{\mu_B\,\frac{\mathrm{d}B}{\mathrm{d}z}}{m}\left(\frac{L}{v}\right)^2`,
    symbols: [
      { tex: String.raw`\Delta z`, key: "gerlach_dz", unit: "m" },
      { tex: String.raw`\mu_B`, key: "gerlach_mu", unit: "J/T" },
      { tex: String.raw`\mathrm{d}B/\mathrm{d}z`, key: "gerlach_G", unit: "T/m" },
      { tex: "m", key: "gerlach_m", unit: "kg" },
      { tex: "L", key: "gerlach_L", unit: "m" },
      { tex: "v", key: "gerlach_v", unit: "m/s" },
    ],
  },
  speed: {
    tex: String.raw`v_\text{rms} = \sqrt{\frac{4kT}{m}}`,
    symbols: [
      { tex: String.raw`v_\text{rms}`, key: "gerlach_vrms", unit: "m/s" },
      { tex: "k", key: "gerlach_k", unit: "J/K" },
      { tex: "T", key: "gerlach_T", unit: "K" },
      { tex: "m", key: "gerlach_m", unit: "kg" },
    ],
  },
  again: {
    tex: String.raw`P = \cos^2 0^\circ = 1`,
    symbols: [{ tex: "P", key: "gerlach_P" }],
  },
  sideways: {
    tex: String.raw`1 - P = 1 - \cos^2 45^\circ = \frac{1}{2}`,
    symbols: [{ tex: "P", key: "gerlach_P" }],
  },
  angle: {
    tex: String.raw`P = \cos^2\frac{\theta}{2} = \frac{1 + \cos\theta}{2}`,
    symbols: [
      { tex: "P", key: "gerlach_P" },
      { tex: String.raw`\theta`, key: "gerlach_theta", unit: "rad" },
    ],
  },
  arrows: {
    tex: String.raw`P_\infty = \int_0^1 e^{-a c}\,\mathrm{d}c = \frac{1 - e^{-a}}{a}\,,\quad a = \frac{\mu_B\,\frac{\mathrm{d}B}{\mathrm{d}z}\,L^2}{4kT\,w}`,
    symbols: [
      { tex: String.raw`P_\infty`, key: "gerlach_Pinf" },
      { tex: "c", key: "gerlach_c" },
      { tex: "a", key: "gerlach_a" },
      { tex: String.raw`\mu_B`, key: "gerlach_mu", unit: "J/T" },
      { tex: String.raw`\mathrm{d}B/\mathrm{d}z`, key: "gerlach_G", unit: "T/m" },
      { tex: "L", key: "gerlach_L", unit: "m" },
      { tex: "k", key: "gerlach_k", unit: "J/K" },
      { tex: "T", key: "gerlach_T", unit: "K" },
      { tex: "w", key: "gerlach_w", unit: "m" },
    ],
  },
});
