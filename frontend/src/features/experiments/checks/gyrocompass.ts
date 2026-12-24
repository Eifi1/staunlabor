import { exhibitChecks } from "../check-types";
import cases from "./gyrocompass.json";

export const CHECKS = exhibitChecks(cases, {
  equator: {
    tex: String.raw`T = \frac{2\pi}{\sqrt{2\,\omega\,\Omega}}`,
    symbols: [
      { tex: "T", key: "gyrocompass_T", unit: "s" },
      { tex: String.raw`\omega`, key: "gyrocompass_omega", unit: "rad/s" },
      { tex: String.raw`\Omega`, key: "gyrocompass_Omega", unit: "rad/s" },
    ],
  },
  latitude: {
    tex: String.raw`T = \frac{2\pi}{\sqrt{2\,\omega\,\Omega \cos\lambda}}`,
    symbols: [
      { tex: "T", key: "gyrocompass_T", unit: "s" },
      { tex: String.raw`\omega`, key: "gyrocompass_omega", unit: "rad/s" },
      { tex: String.raw`\Omega`, key: "gyrocompass_Omega", unit: "rad/s" },
      { tex: String.raw`\lambda`, key: "gyrocompass_lambda", unit: "rad" },
    ],
  },
  ship: {
    tex: String.raw`\tan\delta = \frac{v}{\Omega\,R \cos\lambda}`,
    symbols: [
      { tex: String.raw`\delta`, key: "gyrocompass_delta", unit: "rad" },
      { tex: "v", key: "gyrocompass_v", unit: "m/s" },
      { tex: String.raw`\Omega`, key: "gyrocompass_Omega", unit: "rad/s" },
      { tex: "R", key: "gyrocompass_R", unit: "m" },
      { tex: String.raw`\lambda`, key: "gyrocompass_lambda", unit: "rad" },
    ],
  },
  fast: {
    tex: String.raw`\tan\delta = \frac{v}{\Omega\,R}`,
    symbols: [
      { tex: String.raw`\delta`, key: "gyrocompass_delta", unit: "rad" },
      { tex: "v", key: "gyrocompass_v", unit: "m/s" },
      { tex: String.raw`\Omega`, key: "gyrocompass_Omega", unit: "rad/s" },
      { tex: "R", key: "gyrocompass_R", unit: "m" },
    ],
  },
  moment: {
    tex: String.raw`M = \tfrac{1}{2}\,m\,r^2\,\omega\,\Omega`,
    symbols: [
      { tex: "M", key: "gyrocompass_M", unit: "N·m" },
      { tex: "m", key: "gyrocompass_m", unit: "kg" },
      { tex: "r", key: "gyrocompass_r", unit: "m" },
      { tex: String.raw`\omega`, key: "gyrocompass_omega", unit: "rad/s" },
      { tex: String.raw`\Omega`, key: "gyrocompass_Omega", unit: "rad/s" },
    ],
  },
  damped: {
    tex: String.raw`\varphi = \varphi_0\,e^{-k T_d/2}, \qquad T_d = \frac{2\pi}{\sqrt{2\,\omega\,\Omega - k^2/4}}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "gyrocompass_phi", unit: "rad" },
      { tex: String.raw`\varphi_0`, key: "gyrocompass_phi0", unit: "rad" },
      { tex: "k", key: "gyrocompass_k", unit: "1/s" },
      { tex: "T_d", key: "gyrocompass_Td", unit: "s" },
      { tex: String.raw`\omega`, key: "gyrocompass_omega", unit: "rad/s" },
      { tex: String.raw`\Omega`, key: "gyrocompass_Omega", unit: "rad/s" },
    ],
  },
});
