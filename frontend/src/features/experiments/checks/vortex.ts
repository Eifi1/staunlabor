import { exhibitChecks } from "../check-types";
import cases from "./vortex.json";

export const CHECKS = exhibitChecks(cases, {
  onset: {
    tex: String.raw`U_c = \frac{Re_c\,\nu}{D} = \frac{47 \cdot \nu}{0.02\ \text{m}}, \qquad \nu = \frac{\mu}{\rho} = \frac{0.04914\ \text{Pa·s}}{918.8\ \text{kg/m}^3}`,
    symbols: [
      { tex: "U_c", key: "vortex_Uc", unit: "cm/s" },
      { tex: "Re_c", key: "vortex_Rec" },
      { tex: String.raw`\nu`, key: "vortex_nu", unit: "m²/s" },
      { tex: "D", key: "vortex_D", unit: "m" },
      { tex: String.raw`\mu`, key: "vortex_mu", unit: "Pa·s" },
      { tex: String.raw`\rho`, key: "vortex_rho", unit: "kg/m³" },
    ],
  },
  eddies: {
    tex: String.raw`\frac{L}{D} = 2.28\,\frac{Re - Re_s}{40 - Re_s}, \qquad Re_s = 6.29, \qquad Re = 20`,
    symbols: [
      { tex: "L", key: "vortex_L", unit: "m" },
      { tex: "D", key: "vortex_D", unit: "m" },
      { tex: "Re", key: "vortex_Re" },
      { tex: "Re_s", key: "vortex_Res" },
    ],
  },
  stable: {
    tex: String.raw`f = \frac{F\,\nu}{d^2}, \qquad F = 0.212\,R - 4.5, \qquad R = \frac{U\,d}{\nu} = \frac{0.2\ \text{m/s} \cdot 0.02\ \text{m}}{\nu}`,
    symbols: [
      { tex: "f", key: "vortex_f", unit: "Hz" },
      { tex: "F", key: "vortex_F" },
      { tex: "R", key: "vortex_R" },
      { tex: "U", key: "vortex_U", unit: "m/s" },
      { tex: "d", key: "vortex_d", unit: "m" },
      { tex: String.raw`\nu`, key: "vortex_nu", unit: "m²/s" },
    ],
  },
  question: {
    tex: String.raw`f = \frac{F\,\nu}{d^2}, \qquad F = 0.212\,R - 2.7, \qquad R = \frac{U\,d}{\nu} = \frac{0.05\ \text{m/s} \cdot 0.02\ \text{m}}{1.0034 \cdot 10^{-6}\ \text{m}^2/\text{s}}`,
    symbols: [
      { tex: "f", key: "vortex_f", unit: "Hz" },
      { tex: "F", key: "vortex_F" },
      { tex: "R", key: "vortex_R" },
      { tex: "U", key: "vortex_U", unit: "m/s" },
      { tex: "d", key: "vortex_d", unit: "m" },
      { tex: String.raw`\nu`, key: "vortex_nu", unit: "m²/s" },
    ],
  },
  spread: {
    tex: String.raw`St = \frac{f\,d}{U} = 0.198\left(1 - \frac{19.7}{Re_d}\right) = 0.198\left(1 - \frac{19.7}{996.6}\right)`,
    symbols: [
      { tex: "St", key: "vortex_St" },
      { tex: "f", key: "vortex_f", unit: "Hz" },
      { tex: "d", key: "vortex_d", unit: "m" },
      { tex: "U", key: "vortex_U", unit: "m/s" },
      { tex: "Re_d", key: "vortex_Re" },
    ],
  },
  circulation: {
    tex: String.raw`\frac{v_{st}}{U} = 1 - \frac{\kappa}{2U\lambda}\,\tanh\frac{\pi h}{\lambda} \;\Rightarrow\; \kappa = \frac{2U\lambda\,(1 - c)}{\tanh(0.281\,\pi)}, \qquad \lambda = \frac{v_{st}}{f} = \frac{c\,U}{f}, \qquad c = 0.81`,
    symbols: [
      { tex: "v_{st}", key: "vortex_vst", unit: "m/s" },
      { tex: "U", key: "vortex_U", unit: "m/s" },
      { tex: String.raw`\kappa`, key: "vortex_kappa", unit: "cm²/s" },
      { tex: String.raw`\lambda`, key: "vortex_lambda", unit: "m" },
      { tex: "h", key: "vortex_h", unit: "m" },
      { tex: "c", key: "vortex_c" },
      { tex: "f", key: "vortex_f", unit: "Hz" },
    ],
  },
});
