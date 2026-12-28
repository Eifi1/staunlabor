import { exhibitChecks } from "../check-types";
import cases from "./wedge.json";

const N = { tex: "N", key: "wedge_N", unit: "N" };
const P = { tex: "P", key: "wedge_P", unit: "N" };
const Q = { tex: "Q", key: "wedge_Q", unit: "N" };
const alpha = { tex: String.raw`\alpha`, key: "wedge_alpha", unit: "°" };
const mu = { tex: String.raw`\mu`, key: "wedge_mu" };
const phi = { tex: String.raw`\varphi`, key: "wedge_phi", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  length: { tex: String.raw`\frac{N}{P} = \frac{1}{2\sin(\alpha/2)}`, symbols: [N, P, alpha] },
  sticks: { tex: String.raw`\alpha < 2\varphi, \quad \tan\varphi = \mu`, symbols: [alpha, phi, mu] },
  balance: {
    tex: String.raw`\begin{gathered} P = 2N\left(\sin\tfrac{\alpha}{2} + \mu\cos\tfrac{\alpha}{2}\right) \\ Q = N\left(\cos\tfrac{\alpha}{2} - \mu\sin\tfrac{\alpha}{2}\right) \end{gathered}`,
    symbols: [P, Q, N, alpha, mu],
  },
  pull: {
    tex: String.raw`\begin{gathered} R = \frac{Q}{\cos(\varphi - \alpha/2)} \\ Z = 2R\,\sin\!\left(\varphi - \tfrac{\alpha}{2}\right) \end{gathered}`,
    symbols: [{ tex: "Z", key: "wedge_Z", unit: "N" }, { tex: "R", key: "wedge_R", unit: "N" }, Q, phi, alpha],
  },
  gap: {
    tex: String.raw`w = 2z\tan\tfrac{\alpha}{2}`,
    symbols: [{ tex: "w", key: "wedge_w", unit: "mm" }, { tex: "z", key: "wedge_z", unit: "mm" }, alpha],
  },
  work: {
    tex: String.raw`\eta = 1 - \frac{2\mu N}{P\cos(\alpha/2)}`,
    symbols: [{ tex: String.raw`\eta`, key: "wedge_eta" }, mu, N, P, alpha],
  },
});
