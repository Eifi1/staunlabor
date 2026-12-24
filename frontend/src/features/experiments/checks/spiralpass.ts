import { exhibitChecks } from "../check-types";
import cases from "./spiralpass.json";

export const CHECKS = exhibitChecks(cases, {
  airless: {
    tex: String.raw`R = \frac{v^2 \sin 2\varphi}{g}`,
    symbols: [
      { tex: "R", key: "spiralpass_R", unit: "m" },
      { tex: "v", key: "spiralpass_v", unit: "m/s" },
      { tex: String.raw`\varphi`, key: "spiralpass_phi", unit: "°" },
      { tex: "g", key: "spiralpass_g", unit: "m/s²" },
    ],
  },
  slow: {
    tex: String.raw`f = \frac{h - \sqrt{h^2 - 4M}}{4\pi}`,
    symbols: [
      { tex: "f", key: "spiralpass_f", unit: "1/s" },
      { tex: "h", key: "spiralpass_h", unit: "rad/s" },
      { tex: "M", key: "spiralpass_M", unit: "1/s²" },
    ],
  },
  lean: {
    tex: String.raw`\beta = \frac{g\,\cos\varphi}{v} \cdot \frac{h}{M}`,
    symbols: [
      { tex: String.raw`\beta`, key: "spiralpass_beta", unit: "rad" },
      { tex: "g", key: "spiralpass_g", unit: "m/s²" },
      { tex: String.raw`\varphi`, key: "spiralpass_phi", unit: "°" },
      { tex: "v", key: "spiralpass_v", unit: "m/s" },
      { tex: "h", key: "spiralpass_h", unit: "rad/s" },
      { tex: "M", key: "spiralpass_M", unit: "1/s²" },
    ],
  },
  least: {
    tex: String.raw`n = \frac{60}{2\pi} \cdot 2\sqrt{M}\,\frac{I_\mathrm{t}}{I_\mathrm{s}}`,
    symbols: [
      { tex: "n", key: "spiralpass_n", unit: "1/min" },
      { tex: "M", key: "spiralpass_M", unit: "1/s²" },
      { tex: String.raw`I_\mathrm{t}`, key: "spiralpass_It", unit: "kg m²" },
      { tex: String.raw`I_\mathrm{s}`, key: "spiralpass_Is", unit: "kg m²" },
    ],
  },
  broadside: {
    tex: String.raw`F = \tfrac12\,\rho\,v^2\,S\,C_\mathrm{D}`,
    symbols: [
      { tex: "F", key: "spiralpass_F", unit: "N" },
      { tex: String.raw`\rho`, key: "spiralpass_rho", unit: "kg/m³" },
      { tex: "v", key: "spiralpass_v", unit: "m/s" },
      { tex: "S", key: "spiralpass_S", unit: "m²" },
      { tex: String.raw`C_\mathrm{D}`, key: "spiralpass_CD" },
    ],
  },
  kept: {
    tex: String.raw`\delta = 2\,\varphi`,
    symbols: [
      { tex: String.raw`\delta`, key: "spiralpass_delta", unit: "°" },
      { tex: String.raw`\varphi`, key: "spiralpass_phi", unit: "°" },
    ],
  },
});
