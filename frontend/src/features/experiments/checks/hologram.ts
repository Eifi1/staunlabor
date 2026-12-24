import { exhibitChecks } from "../check-types";
import cases from "./hologram.json";

export const CHECKS = exhibitChecks(cases, {
  stripes: {
    tex: String.raw`d = \frac{\lambda}{\sin\theta_R}`,
    symbols: [
      { tex: "d", key: "hologram_d", unit: "µm" },
      { tex: String.raw`\lambda`, key: "hologram_lambda", unit: "µm" },
      { tex: String.raw`\theta_R`, key: "hologram_thetaR", unit: "°" },
    ],
  },
  rings: {
    tex: String.raw`N = 2 \cdot \frac{r^2}{2\lambda z}`,
    symbols: [
      { tex: "N", key: "hologram_N" },
      { tex: "r", key: "hologram_r", unit: "mm" },
      { tex: String.raw`\lambda`, key: "hologram_lambda", unit: "mm" },
      { tex: "z", key: "hologram_z", unit: "mm" },
    ],
  },
  twin: {
    tex: String.raw`\sin\theta_Z = 2\sin\theta_R - \sin\theta_O`,
    symbols: [
      { tex: String.raw`\theta_Z`, key: "hologram_thetaZ", unit: "°" },
      { tex: String.raw`\theta_R`, key: "hologram_thetaR", unit: "°" },
      { tex: String.raw`\theta_O`, key: "hologram_thetaO", unit: "°" },
    ],
  },
  look_round: {
    tex: String.raw`x = b\,\frac{z_K + D}{z_K - z}`,
    symbols: [
      { tex: "x", key: "hologram_x", unit: "mm" },
      { tex: "b", key: "hologram_b", unit: "mm" },
      { tex: "z_K", key: "hologram_zK", unit: "mm" },
      { tex: "z", key: "hologram_z", unit: "mm" },
      { tex: "D", key: "hologram_D", unit: "mm" },
    ],
  },
  piece: {
    tex: String.raw`\delta = \frac{\lambda z}{L}`,
    symbols: [
      { tex: String.raw`\delta`, key: "hologram_delta", unit: "mm" },
      { tex: String.raw`\lambda`, key: "hologram_lambda", unit: "mm" },
      { tex: "z", key: "hologram_z", unit: "mm" },
      { tex: "L", key: "hologram_L", unit: "mm" },
    ],
  },
  green: {
    tex: String.raw`\sin\theta = \sin\theta_R\left(1 - \frac{\lambda'}{\lambda}\right)`,
    symbols: [
      { tex: String.raw`\theta`, key: "hologram_theta", unit: "°" },
      { tex: String.raw`\theta_R`, key: "hologram_thetaR", unit: "°" },
      { tex: String.raw`\lambda'`, key: "hologram_lambda2", unit: "nm" },
      { tex: String.raw`\lambda`, key: "hologram_lambda", unit: "nm" },
    ],
  },
});
