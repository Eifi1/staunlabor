import { exhibitChecks } from "../check-types";
import cases from "./compton.json";

const SHIFT = { tex: String.raw`\Delta\lambda`, key: "compton_shift", unit: "pm" };
const THETA = { tex: String.raw`\theta`, key: "compton_theta", unit: "°" };
const BEFORE = { tex: String.raw`\lambda`, key: "compton_lambda", unit: "pm" };
const AFTER = { tex: String.raw`\lambda'`, key: "compton_lambda_after", unit: "pm" };

export const CHECKS = exhibitChecks(cases, {
  right: {
    tex: String.raw`\begin{aligned} \Delta\lambda &= \frac{h}{m\,c} = 2.42631\ \text{pm} \\ \theta &= 90^\circ \end{aligned}`,
    symbols: [
      SHIFT,
      { tex: "h", key: "compton_h", unit: "J·s" },
      { tex: "m", key: "compton_m", unit: "kg" },
      { tex: "c", key: "compton_c", unit: "m/s" },
      THETA,
    ],
  },
  back: {
    tex: String.raw`\begin{aligned} \Delta\lambda &= 4.84\ \text{pm} \cdot \sin^2\tfrac{\theta}{2} \\ \theta &= 180^\circ \end{aligned}`,
    symbols: [SHIFT, THETA],
  },
  graphite: {
    tex: String.raw`\begin{aligned} \Delta\lambda &= \lambda' - \lambda \\ &= 73.0\ \text{pm} - 70.8\ \text{pm} \end{aligned}`,
    symbols: [SHIFT, BEFORE, AFTER],
  },
  gamma: {
    tex: String.raw`\begin{aligned} \lambda' &= 6.8\ \text{pm} \\ \lambda &= 2.2\ \text{pm}, \quad \theta = 135^\circ \end{aligned}`,
    symbols: [AFTER, BEFORE, THETA],
  },
  edge: {
    tex: String.raw`\begin{aligned} K &= E - \frac{E}{1 + \frac{2E}{m c^2}} \\ E &= 661.7\ \text{keV} \end{aligned}`,
    symbols: [
      { tex: "K", key: "compton_K", unit: "keV" },
      { tex: "E", key: "compton_E", unit: "keV" },
      { tex: "m c^2", key: "compton_rest", unit: "keV" },
    ],
  },
  triangle: {
    tex: String.raw`\begin{aligned} \tan\varphi &= \frac{h/\lambda'}{h/\lambda} = \frac{\lambda}{\lambda'} \\ \theta &= 90^\circ \end{aligned}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "compton_phi", unit: "°" },
      { tex: "h", key: "compton_h", unit: "J·s" },
      BEFORE,
      AFTER,
      THETA,
    ],
  },
});
