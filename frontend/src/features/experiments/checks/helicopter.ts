import { exhibitChecks } from "../check-types";
import cases from "./helicopter.json";

export const CHECKS = exhibitChecks(cases, {
  hold: {
    tex: String.raw`F = \frac{Q}{\ell} = \frac{P}{\Omega\,\ell}`,
    symbols: [
      { tex: "F", key: "helicopter_Fh", unit: "N" },
      { tex: "Q", key: "helicopter_Q", unit: "N·m" },
      { tex: "P", key: "helicopter_P", unit: "W" },
      { tex: String.raw`\Omega`, key: "helicopter_Omega", unit: "rad/s" },
      { tex: String.raw`\ell`, key: "helicopter_arm", unit: "m" },
    ],
  },
  light: {
    tex: String.raw`F = \frac{P}{\Omega\,\ell}`,
    symbols: [
      { tex: "F", key: "helicopter_Fh", unit: "N" },
      { tex: "P", key: "helicopter_P", unit: "W" },
      { tex: String.raw`\Omega`, key: "helicopter_Omega", unit: "rad/s" },
      { tex: String.raw`\ell`, key: "helicopter_arm", unit: "m" },
    ],
  },
  share: {
    tex: String.raw`\eta = \frac{P_\mathrm{t}}{P + P_\mathrm{t}}`,
    symbols: [
      { tex: String.raw`\eta`, key: "helicopter_eta" },
      { tex: String.raw`P_\mathrm{t}`, key: "helicopter_Pt", unit: "W" },
      { tex: "P", key: "helicopter_P", unit: "W" },
    ],
  },
  momentum: {
    tex: String.raw`P = \sqrt{\frac{T^3}{2\rho A}}`,
    symbols: [
      { tex: "P", key: "helicopter_P", unit: "W" },
      { tex: "T", key: "helicopter_T", unit: "N" },
      { tex: String.raw`\rho`, key: "helicopter_rho", unit: "kg/m³" },
      { tex: "A", key: "helicopter_A", unit: "m²" },
    ],
  },
  first_turn: {
    tex: String.raw`t = \sqrt{\frac{2 \cdot 2\pi\,I}{F\,\ell}}`,
    symbols: [
      { tex: "t", key: "helicopter_time", unit: "s" },
      { tex: "I", key: "helicopter_I", unit: "kg·m²" },
      { tex: "F", key: "helicopter_F", unit: "N" },
      { tex: String.raw`\ell`, key: "helicopter_arm", unit: "m" },
    ],
  },
  settled: {
    tex: String.raw`\omega_\infty = \frac{0.1\,Q}{b\,I}`,
    symbols: [
      { tex: String.raw`\omega_\infty`, key: "helicopter_omega_end", unit: "rad/s" },
      { tex: "Q", key: "helicopter_Q", unit: "N·m" },
      { tex: "b", key: "helicopter_b", unit: "1/s" },
      { tex: "I", key: "helicopter_I", unit: "kg·m²" },
    ],
  },
});
