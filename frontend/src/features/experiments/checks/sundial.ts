import { exhibitChecks } from "../check-types";
import cases from "./sundial.json";

export const CHECKS = exhibitChecks(cases, {
  hour: {
    tex: String.raw`\tan\theta = \frac{\tan(15^\circ\,t)}{\sin\varphi}`,
    symbols: [
      { tex: String.raw`\theta`, key: "sundial_theta", unit: "°" },
      { tex: "t", key: "sundial_t", unit: "h" },
      { tex: String.raw`\varphi`, key: "sundial_phi", unit: "°" },
    ],
  },
  solstice: {
    tex: String.raw`Y = W\cos\varphi\,\tan\delta, \qquad \delta = 23.44^\circ`,
    symbols: [
      { tex: "Y", key: "sundial_Y", unit: "m" },
      { tex: "W", key: "sundial_W", unit: "m" },
      { tex: String.raw`\varphi`, key: "sundial_phi", unit: "°" },
      { tex: String.raw`\delta`, key: "sundial_delta", unit: "°" },
    ],
  },
  equinox: {
    tex: String.raw`\delta = 0^\circ`,
    symbols: [{ tex: String.raw`\delta`, key: "sundial_delta", unit: "°" }],
  },
  fast: {
    tex: String.raw`\begin{gathered} \Delta t = -2e\sin M + y\sin(2M + 2\lambda_p) - \tfrac54 e^2\sin 2M + 4ey\sin M\cos(2M + 2\lambda_p) - \tfrac12 y^2\sin(4M + 4\lambda_p), \\ y = \tan^2\tfrac{\varepsilon}{2}, \qquad M = 6.24004077 + 0.01720197\,D \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "sundial_dt", unit: "min" },
      { tex: "e", key: "sundial_e" },
      { tex: "y", key: "sundial_y" },
      { tex: String.raw`\varepsilon`, key: "sundial_eps", unit: "°" },
      { tex: String.raw`\lambda_p`, key: "sundial_lp", unit: "°" },
      { tex: "M", key: "sundial_M", unit: "rad" },
      { tex: "D", key: "sundial_D", unit: "d" },
    ],
  },
  slow: {
    tex: String.raw`\begin{gathered} \Delta t = -2e\sin M + y\sin(2M + 2\lambda_p) - \tfrac54 e^2\sin 2M + 4ey\sin M\cos(2M + 2\lambda_p) - \tfrac12 y^2\sin(4M + 4\lambda_p), \\ y = \tan^2\tfrac{\varepsilon}{2}, \qquad M = 6.24004077 + 0.01720197\,D \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "sundial_dt", unit: "min" },
      { tex: "e", key: "sundial_e" },
      { tex: "y", key: "sundial_y" },
      { tex: String.raw`\varepsilon`, key: "sundial_eps", unit: "°" },
      { tex: String.raw`\lambda_p`, key: "sundial_lp", unit: "°" },
      { tex: "M", key: "sundial_M", unit: "rad" },
      { tex: "D", key: "sundial_D", unit: "d" },
    ],
  },
  zone: {
    tex: String.raw`\Delta t_U = (15^\circ - \lambda)\cdot 4\,\tfrac{\mathrm{min}}{1^\circ}`,
    symbols: [
      { tex: String.raw`\Delta t_U`, key: "sundial_lead", unit: "min" },
      { tex: String.raw`\lambda`, key: "sundial_lambda", unit: "°" },
    ],
  },
});
