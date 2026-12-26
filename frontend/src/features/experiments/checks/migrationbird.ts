import { exhibitChecks } from "../check-types";
import cases from "./migrationbird.json";

const D = { tex: "d", key: "migrationbird_d", unit: "km" };
const R = { tex: "R", key: "migrationbird_R", unit: "km" };
const PHI_1 = { tex: String.raw`\varphi_1`, key: "migrationbird_phi1", unit: "°" };
const PHI_2 = { tex: String.raw`\varphi_2`, key: "migrationbird_phi2", unit: "°" };
const ALPHA_0 = { tex: String.raw`\alpha_0`, key: "migrationbird_alpha0", unit: "°" };
const FLOWN = { tex: "L", key: "migrationbird_L", unit: "km" };
const S = { tex: "s", key: "migrationbird_s", unit: "km" };
const TIMES = String.raw`\frac{L}{d}`;

export const CHECKS = exhibitChecks(cases, {
  shortest: {
    tex: String.raw`\begin{aligned} \cos\frac{d}{R} = {}& \sin\varphi_1\sin\varphi_2 \\ & + \cos\varphi_1\cos\varphi_2\cos\lambda_{12} \end{aligned}`,
    symbols: [D, R, PHI_1, PHI_2, { tex: String.raw`\lambda_{12}`, key: "migrationbird_lambda12", unit: "°" }],
  },
  stars: {
    tex: String.raw`${TIMES} = 1.01 \quad (\alpha = \alpha_0)`,
    symbols: [FLOWN, D, { tex: String.raw`\alpha`, key: "migrationbird_alpha", unit: "°" }, ALPHA_0],
  },
  clock: {
    tex: String.raw`${TIMES} = 1.00`,
    symbols: [FLOWN, D],
  },
  sunset: {
    tex: String.raw`${TIMES} = 1.09`,
    symbols: [FLOWN, D],
  },
  turn: {
    tex: String.raw`\Delta\alpha \approx \Delta\lambda\,\sin\varphi_1`,
    symbols: [
      { tex: String.raw`\Delta\alpha`, key: "migrationbird_dalpha", unit: "°" },
      { tex: String.raw`\Delta\lambda`, key: "migrationbird_dlambda", unit: "°" },
      PHI_1,
    ],
  },
  wind: {
    tex: String.raw`\begin{gathered} \tan\beta = \frac{s\sin\alpha_0 + w}{s\cos\alpha_0} \\ \lambda_2 = \lambda_1 + \tan\beta\,(\psi_2 - \psi_1) \\ \psi = \operatorname{arsinh}(\tan\varphi) \end{gathered}`,
    symbols: [
      { tex: String.raw`\beta`, key: "migrationbird_beta", unit: "°" },
      S,
      ALPHA_0,
      { tex: "w", key: "migrationbird_w", unit: "km" },
      { tex: String.raw`\lambda_1,\ \lambda_2`, key: "migrationbird_lambda", unit: "rad" },
      { tex: String.raw`\psi`, key: "migrationbird_psi" },
      { tex: String.raw`\varphi`, key: "migrationbird_phi", unit: "°" },
    ],
  },
});
