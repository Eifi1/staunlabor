import { exhibitChecks } from "../check-types";
import cases from "./cardanjoint.json";

const DRIVE = { tex: "n_1", key: "cardanjoint_n1", unit: "1/min" };
const FASTEST = { tex: String.raw`n_{\max}`, key: "cardanjoint_nmax", unit: "1/min" };
const BEND = { tex: String.raw`\beta`, key: "cardanjoint_beta", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  faster: {
    tex: String.raw`n_{\max} = \frac{n_1}{\cos\beta} = \frac{100}{\cos 25^\circ}`,
    symbols: [FASTEST, DRIVE, BEND],
  },
  permitted: {
    tex: String.raw`\begin{gathered} q = \frac{1}{\cos\beta} - \cos\beta \\ \beta = 19.64^\circ \end{gathered}`,
    symbols: [{ tex: "q", key: "cardanjoint_q" }, BEND],
  },
  flywheel: {
    tex: String.raw`\begin{gathered} \alpha = \omega_1^2\,\frac{\cos\beta\,\sin^2\!\beta\,\sin 2\theta}{(1 - \sin^2\!\beta\,\cos^2\!\theta)^2} \\[4pt] \cos 2\theta \approx \frac{\sin^2\!\beta}{2 - \sin^2\!\beta} \end{gathered}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "cardanjoint_alpha", unit: "rad/s²" },
      { tex: String.raw`\omega_1`, key: "cardanjoint_omega1", unit: "rad/s" },
      BEND,
      { tex: String.raw`\theta`, key: "cardanjoint_theta", unit: "°" },
    ],
  },
  double: {
    tex: String.raw`n_3 = n_1`,
    symbols: [{ tex: "n_3", key: "cardanjoint_n3", unit: "1/min" }, DRIVE],
  },
  crossed: {
    tex: String.raw`\begin{gathered} n_{\max} = \frac{n_1}{\cos 45^\circ\cdot\cos 45^\circ} \\[4pt] = \frac{n_1}{\cos 60^\circ} = 2\,n_1 \end{gathered}`,
    symbols: [FASTEST, DRIVE],
  },
  lead: {
    tex: String.raw`\begin{gathered} \tan\theta = \sqrt{\cos\beta} \\ \varphi - \theta = 90^\circ - 2\theta \end{gathered}`,
    symbols: [
      { tex: String.raw`\theta`, key: "cardanjoint_theta", unit: "°" },
      { tex: String.raw`\varphi`, key: "cardanjoint_phi", unit: "°" },
      BEND,
    ],
  },
});
