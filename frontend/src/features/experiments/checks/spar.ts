import { exhibitChecks } from "../check-types";
import cases from "./spar.json";

export const CHECKS = exhibitChecks(cases, {
  birefringence: {
    tex: String.raw`n^2 - 1 = C_1 + \frac{C_2\,\lambda^2}{\lambda^2 - C_3} + \frac{C_4\,\lambda^2}{\lambda^2 - C_5}, \qquad \Delta n = n_e - n_o`,
    symbols: [
      { tex: "n", key: "spar_n" },
      { tex: String.raw`\lambda`, key: "spar_lambda", unit: "µm" },
      { tex: String.raw`C_1 \ldots C_5`, key: "spar_C" },
      { tex: String.raw`\Delta n`, key: "spar_dn" },
    ],
  },
  axis: {
    tex: String.raw`\theta = 90^\circ - 45^\circ 20' = 44^\circ 40', \qquad \cos^2\theta = \frac{1 + 2\cos\delta}{3}, \quad \delta = 74^\circ 55'`,
    symbols: [
      { tex: String.raw`\theta`, key: "spar_theta", unit: "°" },
      { tex: String.raw`\delta`, key: "spar_delta", unit: "°" },
    ],
  },
  displacer: {
    tex: String.raw`\tan\theta = \frac{n_e^2 - n_o^2}{n_e^2 + n_o^2}, \qquad d = t\,\tan\theta`,
    symbols: [
      { tex: String.raw`\theta`, key: "spar_dev", unit: "°" },
      { tex: "n_o", key: "spar_no" },
      { tex: "n_e", key: "spar_ne" },
      { tex: "d", key: "spar_d", unit: "mm" },
      { tex: "t", key: "spar_t", unit: "mm" },
    ],
  },
  huygens: {
    tex: String.raw`\rho_H \approx 6^\circ 40' = 6.667^\circ`,
    symbols: [{ tex: String.raw`\rho_H`, key: "spar_rhoH", unit: "°" }],
  },
  separation: {
    tex: String.raw`(x, z) = \big(a\cos\tau\,\sin\theta + b\sin\tau\,\cos\theta,\ a\cos\tau\,\cos\theta - b\sin\tau\,\sin\theta\big), \quad a = \frac{1}{n_o},\ b = \frac{1}{n_e}, \quad \frac{\mathrm{d}z}{\mathrm{d}\tau} = 0, \quad d = t\,\frac{x}{z}`,
    symbols: [
      { tex: "x, z", key: "spar_xz" },
      { tex: "a, b", key: "spar_ab" },
      { tex: String.raw`\tau`, key: "spar_tp", unit: "rad" },
      { tex: String.raw`\theta`, key: "spar_theta", unit: "°" },
      { tex: "n_o", key: "spar_no" },
      { tex: "n_e", key: "spar_ne" },
      { tex: "d", key: "spar_d", unit: "mm" },
      { tex: "t", key: "spar_t", unit: "mm" },
    ],
  },
  pair: {
    tex: String.raw`I = \tfrac{1}{2}\cos^2(\varphi_2 - \varphi_1), \quad \tfrac{1}{2}\sin^2(\varphi_2 - \varphi_1); \qquad \varphi_2 - \varphi_1 = 45^\circ \ \Rightarrow\ I = \tfrac{1}{4}`,
    symbols: [
      { tex: "I", key: "spar_I" },
      { tex: String.raw`\varphi_1, \varphi_2`, key: "spar_phi12", unit: "°" },
    ],
  },
});
