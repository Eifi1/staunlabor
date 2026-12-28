import { exhibitChecks } from "../check-types";
import cases from "./freethrow.json";

export const CHECKS = exhibitChecks(cases, {
  flattest: {
    tex: String.raw`\begin{gathered}\theta_{\min} = 40.9^\circ \\ r = 0.12\ \text{m}, \quad R = 0.23\ \text{m} \\ H = 3.05\ \text{m}, \quad d = 4.6\ \text{m}\end{gathered}`,
    symbols: [
      { tex: String.raw`\theta_{\min}`, key: "freethrow_theta_min", unit: "°" },
      { tex: "r", key: "freethrow_r", unit: "m" },
      { tex: "R", key: "freethrow_R", unit: "m" },
      { tex: "H", key: "freethrow_H", unit: "m" },
      { tex: "d", key: "freethrow_d", unit: "m" },
    ],
  },
  room: {
    tex: String.raw`\begin{gathered}v^-(47^\circ) = v^-(57.5^\circ) \\ {} = 7.59\ \text{m/s}\end{gathered}`,
    symbols: [{ tex: "v^-", key: "freethrow_v_slow", unit: "m/s" }],
  },
  halfway: {
    tex: String.raw`\begin{gathered}\theta^* = \frac{90^\circ + \alpha}{2} \\ \tan\alpha = \frac{H - h}{d} = \frac{1.05}{4.2}\end{gathered}`,
    symbols: [
      { tex: String.raw`\theta^*`, key: "freethrow_theta_star", unit: "°" },
      { tex: String.raw`\alpha`, key: "freethrow_elevation", unit: "°" },
      { tex: "H", key: "freethrow_H", unit: "m" },
      { tex: "h", key: "freethrow_h", unit: "m" },
      { tex: "d", key: "freethrow_d", unit: "m" },
    ],
  },
  slit: {
    tex: String.raw`\begin{gathered}\tan\alpha = \tan 45^\circ - \frac{2\cdot 1.05}{4.2} \\ {} = 0.5 \\ s = 2R\sin\alpha = \frac{46\ \text{cm}}{\sqrt{5}}\end{gathered}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "freethrow_alpha", unit: "°" },
      { tex: "s", key: "freethrow_s", unit: "cm" },
      { tex: "R", key: "freethrow_R", unit: "cm" },
    ],
  },
  share: {
    tex: String.raw`\begin{gathered}P = \Phi\!\left(\frac{v^+ - v}{\sigma_v}\right) \\ {} - \Phi\!\left(\frac{v^- - v}{\sigma_v}\right) \\ v = 7.4\ \text{m/s} \\ \sigma_v = 0.074\ \text{m/s}\end{gathered}`,
    symbols: [
      { tex: "P", key: "freethrow_P", unit: "%" },
      { tex: String.raw`\Phi`, key: "freethrow_Phi" },
      { tex: "v^+", key: "freethrow_v_fast", unit: "m/s" },
      { tex: "v^-", key: "freethrow_v_slow", unit: "m/s" },
      { tex: "v", key: "freethrow_v", unit: "m/s" },
      { tex: String.raw`\sigma_v`, key: "freethrow_sigma_v", unit: "m/s" },
    ],
  },
  steady: {
    tex: String.raw`\begin{gathered}\theta_0 \to \theta^* = \frac{90^\circ + \alpha}{2} \\ \sigma_\theta = 5^\circ, \quad \sigma_v = 0.1\,\%\end{gathered}`,
    symbols: [
      { tex: String.raw`\theta_0`, key: "freethrow_theta_0", unit: "°" },
      { tex: String.raw`\theta^*`, key: "freethrow_theta_star", unit: "°" },
      { tex: String.raw`\alpha`, key: "freethrow_elevation", unit: "°" },
      { tex: String.raw`\sigma_\theta`, key: "freethrow_sigma_theta", unit: "°" },
      { tex: String.raw`\sigma_v`, key: "freethrow_sigma_v_pct", unit: "%" },
    ],
  },
});
