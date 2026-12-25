import { exhibitChecks } from "../check-types";
import cases from "./locate.json";

export const CHECKS = exhibitChecks(cases, {
  side: {
    tex: String.raw`\Delta t = \frac{a}{c}\left(\frac{\pi}{2} + 1\right)`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "locate_dt", unit: "s" },
      { tex: "a", key: "locate_a", unit: "m" },
      { tex: "c", key: "locate_c", unit: "m/s" },
    ],
  },
  deep: {
    tex: String.raw`\Delta t = \frac{3a}{c}\,\sin 90^\circ`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "locate_dt", unit: "s" },
      { tex: "a", key: "locate_a", unit: "m" },
      { tex: "c", key: "locate_c", unit: "m/s" },
    ],
  },
  one_degree: {
    tex: String.raw`\delta = \frac{c\,\Delta t_{\min}}{2a}`,
    symbols: [
      { tex: String.raw`\delta`, key: "locate_delta", unit: "rad" },
      { tex: String.raw`\Delta t_{\min}`, key: "locate_dtmin", unit: "s" },
      { tex: "a", key: "locate_a", unit: "m" },
      { tex: "c", key: "locate_c", unit: "m/s" },
    ],
  },
  half_swing: {
    tex: String.raw`\psi = 360^\circ \cdot f\,\Delta t`,
    symbols: [
      { tex: String.raw`\psi`, key: "locate_psi", unit: "°" },
      { tex: "f", key: "locate_f", unit: "Hz" },
      { tex: String.raw`\Delta t`, key: "locate_dt", unit: "s" },
    ],
  },
  doubled: {
    tex: String.raw`\frac{p}{p_0} = 1 + 1 = 2`,
    symbols: [
      { tex: "p", key: "locate_p", unit: "Pa" },
      { tex: "p_0", key: "locate_p0", unit: "Pa" },
    ],
  },
  turned: {
    tex: String.raw`\begin{gathered} \Delta t_2 - \Delta t_1 = \\[0.4em] \frac{a}{c}\left(\theta_2 + \sin\theta_2 - \theta_1 - \sin\theta_1\right) \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta t_1,\ \Delta t_2`, key: "locate_dts", unit: "s" },
      { tex: "a", key: "locate_a", unit: "m" },
      { tex: "c", key: "locate_c", unit: "m/s" },
      { tex: String.raw`\theta_1,\ \theta_2`, key: "locate_thetas", unit: "rad" },
    ],
  },
});
