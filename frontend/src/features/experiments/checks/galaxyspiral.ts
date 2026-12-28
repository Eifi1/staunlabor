import { exhibitChecks } from "../check-types";
import cases from "./galaxyspiral.json";

const PITCH = { tex: String.raw`\alpha`, key: "galaxyspiral_alpha", unit: "°" };
const RADIUS = { tex: "R", key: "galaxyspiral_R", unit: "kpc" };
const TIME = { tex: "t", key: "galaxyspiral_t", unit: "Myr" };
const AROUND = { tex: String.raw`\Omega`, key: "galaxyspiral_omega", unit: "rad/Myr" };
const PATTERN = { tex: String.raw`\Omega_\mathrm{p}`, key: "galaxyspiral_pattern", unit: "rad/Myr" };
const SPEED = { tex: "v", key: "galaxyspiral_v", unit: "kpc/Myr" };
const ARMS = { tex: "m", key: "galaxyspiral_m" };

export const CHECKS = exhibitChecks(cases, {
  material: {
    tex: String.raw`\cot\alpha = R\, t \left|\frac{\mathrm{d}\Omega}{\mathrm{d}R}\right|`,
    symbols: [PITCH, RADIUS, TIME, AROUND],
  },
  ovals: {
    tex: String.raw`\cot\alpha = R\, t \left|\frac{\mathrm{d}(\Omega - \kappa/2)}{\mathrm{d}R}\right|`,
    symbols: [PITCH, RADIUS, TIME, AROUND, { tex: String.raw`\kappa`, key: "galaxyspiral_kappa", unit: "rad/Myr" }],
  },
  corotation: {
    tex: String.raw`R_\mathrm{c} = \frac{v}{\Omega_\mathrm{p}}`,
    symbols: [{ tex: String.raw`R_\mathrm{c}`, key: "galaxyspiral_Rc", unit: "kpc" }, SPEED, PATTERN],
  },
  apart: {
    tex: String.raw`\Delta R = \frac{2\pi R}{m} \tan\alpha`,
    symbols: [{ tex: String.raw`\Delta R`, key: "galaxyspiral_gap", unit: "kpc" }, RADIUS, ARMS, PITCH],
  },
  passing: {
    tex: String.raw`T = \frac{2\pi}{m\,|\Omega - \Omega_\mathrm{p}|}`,
    symbols: [{ tex: "T", key: "galaxyspiral_T", unit: "Myr" }, ARMS, AROUND, PATTERN],
  },
  closest: {
    tex: String.raw`q = \min_{\varphi} \frac{\Delta R(\varphi)}{\Delta G}`,
    symbols: [
      { tex: "q", key: "galaxyspiral_q" },
      { tex: String.raw`\Delta R(\varphi)`, key: "galaxyspiral_dR", unit: "kpc" },
      { tex: String.raw`\Delta G`, key: "galaxyspiral_dG", unit: "kpc" },
    ],
  },
});
