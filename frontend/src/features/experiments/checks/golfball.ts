import { exhibitChecks } from "../check-types";
import cases from "./golfball.json";

export const CHECKS = exhibitChecks(cases, {
  men: {
    tex: String.raw`C_D = 0.24 + 0.18\,S + 0.06\,\sin\!\left(\pi\,\frac{\mathrm{Re} - 90\,000}{200\,000}\right), \qquad C_L = 0.54\,S^{0.4}`,
    symbols: [
      { tex: "C_D", key: "golfball_CD" },
      { tex: "C_L", key: "golfball_CL" },
      { tex: "S", key: "golfball_S" },
      { tex: String.raw`\mathrm{Re}`, key: "golfball_Re" },
    ],
  },
  women: {
    tex: String.raw`C_D = 0.24 + 0.18\,S + 0.06\,\sin\!\left(\pi\,\frac{\mathrm{Re} - 90\,000}{200\,000}\right), \qquad C_L = 0.54\,S^{0.4}`,
    symbols: [
      { tex: "C_D", key: "golfball_CD" },
      { tex: "C_L", key: "golfball_CL" },
      { tex: "S", key: "golfball_S" },
      { tex: String.raw`\mathrm{Re}`, key: "golfball_Re" },
    ],
  },
  half: {
    tex: String.raw`\frac{x_{\mathrm{s}}}{x_{\mathrm{d}}} \approx \tfrac{1}{2}`,
    symbols: [
      { tex: String.raw`x_{\mathrm{s}}`, key: "golfball_xs", unit: "m" },
      { tex: String.raw`x_{\mathrm{d}}`, key: "golfball_xd", unit: "m" },
    ],
  },
  tunnel: {
    tex: String.raw`D = \tfrac{1}{2}\,\rho\,C_D\,A\,v^2`,
    symbols: [
      { tex: "D", key: "golfball_D", unit: "N" },
      { tex: String.raw`\rho`, key: "golfball_rho", unit: "kg/m³" },
      { tex: "C_D", key: "golfball_CD" },
      { tex: "A", key: "golfball_A", unit: "m²" },
      { tex: "v", key: "golfball_v", unit: "m/s" },
    ],
  },
  decay: {
    tex: String.raw`\tau = \frac{r}{0.000\,02\,v}`,
    symbols: [
      { tex: String.raw`\tau`, key: "golfball_tau", unit: "s" },
      { tex: "r", key: "golfball_r", unit: "m" },
      { tex: "v", key: "golfball_v", unit: "m/s" },
    ],
  },
  steps: {
    tex: String.raw`\dot v = -\frac{D}{m} - g\sin\gamma\,, \qquad v\,\dot\gamma = \frac{L}{m} - g\cos\gamma`,
    symbols: [
      { tex: "v", key: "golfball_v", unit: "m/s" },
      { tex: String.raw`\gamma`, key: "golfball_gamma", unit: "rad" },
      { tex: "D", key: "golfball_D", unit: "N" },
      { tex: "L", key: "golfball_L", unit: "N" },
      { tex: "m", key: "golfball_m", unit: "kg" },
      { tex: "g", key: "golfball_g", unit: "m/s²" },
    ],
  },
});
