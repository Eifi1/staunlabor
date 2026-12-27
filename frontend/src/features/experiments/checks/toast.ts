import { exhibitChecks } from "../check-types";
import cases from "./toast.json";

const ALPHA = { tex: String.raw`\alpha`, key: "toast_alpha", unit: "°" };
const DELTA = { tex: String.raw`\delta`, key: "toast_delta", unit: "m" };
const HALF = { tex: "a", key: "toast_a", unit: "m" };
const OMEGA = { tex: String.raw`\omega`, key: "toast_omega", unit: "rad/s" };
const OVER = { tex: String.raw`\delta`, key: "toast_delta", unit: "cm" };

export const CHECKS = exhibitChecks(cases, {
  slip: {
    tex: String.raw`\begin{gathered} \tan\alpha = \frac{\mu_s}{1 + 9\,\delta^2/a^2} \\[4pt] \mu_s = 0.32 \\ \delta = 0.01\ \text{m}, \quad a = 0.051\ \text{m} \end{gathered}`,
    symbols: [ALPHA, { tex: String.raw`\mu_s`, key: "toast_mus" }, DELTA, HALF],
  },
  rate: {
    tex: String.raw`\begin{gathered} \omega = \sqrt{\frac{6\,g\,\delta\,\sin\alpha}{a^2 + 3\,\delta^2}} \\[4pt] \delta = 0.01\ \text{m}, \quad a = 0.051\ \text{m} \\ \alpha = 13.37^\circ \end{gathered}`,
    symbols: [OMEGA, { tex: "g", key: "toast_g", unit: "m/s²" }, DELTA, HALF, ALPHA],
  },
  smooth: {
    tex: String.raw`\begin{gathered} \varphi_d \simeq 0.713\ \text{rad} \\[4pt] \mu_s = \mu_k = 0, \quad \delta = 1\ \text{cm} \end{gathered}`,
    symbols: [
      { tex: String.raw`\varphi_d`, key: "toast_phid", unit: "rad" },
      { tex: String.raw`\mu_s,\ \mu_k`, key: "toast_mu" },
      OVER,
    ],
  },
  filmed_little: {
    tex: String.raw`\begin{gathered} \omega = 6.93 \pm 0.26\ \text{rad/s} \\ \delta = 0.10\ \text{cm} \end{gathered}`,
    symbols: [OMEGA, OVER],
  },
  filmed_more: {
    tex: String.raw`\begin{gathered} \omega = 11.57 \pm 0.37\ \text{rad/s} \\ \delta = 1.10\ \text{cm} \end{gathered}`,
    symbols: [OMEGA, OVER],
  },
  changes_sides: {
    tex: String.raw`\varphi = 270^\circ, \qquad \delta = 0.8\ \text{cm}`,
    symbols: [{ tex: String.raw`\varphi`, key: "toast_phi", unit: "°" }, OVER],
  },
});
