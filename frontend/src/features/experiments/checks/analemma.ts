import { exhibitChecks } from "../check-types";
import cases from "./analemma.json";

const TILT = { tex: String.raw`\varepsilon`, key: "analemma_epsilon", unit: "°" };
const AUXILIARY = { tex: "y", key: "analemma_y" };
const ECCENTRICITY = { tex: "e", key: "analemma_e" };
const NEAREST = { tex: String.raw`\lambda_{\text{p}}`, key: "analemma_lambdap", unit: "°" };
const ANOMALY = { tex: "M", key: "analemma_M", unit: "rad" };
const LEAD = { tex: String.raw`\Delta t`, key: "analemma_dt", unit: "min" };
const MOST_AHEAD = { tex: String.raw`\Delta t_{\text{max}}`, key: "analemma_dtmax", unit: "min" };
const MOST_BEHIND = { tex: String.raw`\Delta t_{\text{min}}`, key: "analemma_dtmin", unit: "min" };

export const CHECKS = exhibitChecks(cases, {
  tilt: {
    tex: String.raw`\begin{gathered} \Delta t_{\text{max}} = \frac{720\ \text{min}}{\pi}\,\arcsin y, \\ y = \tan^2\frac{\varepsilon}{2} \end{gathered}`,
    symbols: [MOST_AHEAD, AUXILIARY, TILT],
  },
  ellipse: {
    tex: String.raw`\Delta t_{\text{max}} = \frac{720\ \text{min}}{\pi}\cdot 2e`,
    symbols: [MOST_AHEAD, ECCENTRICITY],
  },
  november: {
    tex: String.raw`\begin{gathered} \frac{\pi\,\Delta t}{720\ \text{min}} = \\ \begin{aligned} & -2e\sin M + y\sin(2M + 2\lambda_{\text{p}}) \\ & - \tfrac54 e^2\sin 2M \\ & + 4ey\sin M\cos(2M + 2\lambda_{\text{p}}) \\ & - \tfrac12 y^2\sin(4M + 4\lambda_{\text{p}}), \end{aligned} \\ M = 6.24004 + 0.0172020\,D \end{gathered}`,
    symbols: [LEAD, ECCENTRICITY, AUXILIARY, ANOMALY, NEAREST, { tex: "D", key: "analemma_D" }],
  },
  december: {
    tex: String.raw`\begin{aligned} T - 24\ \text{h} &= \Delta t_n - \Delta t_{n+1} \\ &= 29.9\ \text{s} \end{aligned}`,
    symbols: [
      { tex: "T", key: "analemma_T", unit: "h" },
      { tex: String.raw`\Delta t_n`, key: "analemma_dtn", unit: "s" },
    ],
  },
  year1246: {
    tex: String.raw`\begin{gathered} \Delta t_{\text{max}} = 15\ \text{min}\ 39\ \text{s}, \\ \lambda_{\text{p}} = 270^\circ \end{gathered}`,
    symbols: [MOST_AHEAD, NEAREST],
  },
  mars: {
    tex: String.raw`\begin{gathered} \Delta t_{\text{min}} = -51.1\ \text{min}, \\ e = 0.0934, \\ \varepsilon = 25.192^\circ \end{gathered}`,
    symbols: [MOST_BEHIND, ECCENTRICITY, TILT],
  },
});
