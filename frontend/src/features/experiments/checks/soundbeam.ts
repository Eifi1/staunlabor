import { exhibitChecks } from "../check-types";
import cases from "./soundbeam.json";

const THETA = { tex: String.raw`\theta`, key: "soundbeam_theta", unit: "°" };
const D = { tex: "d", key: "soundbeam_d", unit: "cm" };
const WAVE = { tex: String.raw`\lambda`, key: "soundbeam_lambda", unit: "cm" };

export const CHECKS = exhibitChecks(cases, {
  radar: {
    tex: String.raw`\begin{aligned} \Delta\varphi &= 360^\circ \cdot \frac{d}{\lambda} \sin\theta \\ d &= 15\ \text{cm}, \quad \lambda = 10\ \text{cm} \\ \theta &= 40^\circ \end{aligned}`,
    symbols: [{ tex: String.raw`\Delta\varphi`, key: "soundbeam_dphi", unit: "°" }, D, WAVE, THETA],
  },
  second: {
    tex: String.raw`\begin{aligned} \sin\theta &= \sin\theta_0 - \frac{\lambda}{d} \\ \theta_0 &= 40^\circ, \quad \frac{\lambda}{d} = \frac{10}{15} \end{aligned}`,
    symbols: [THETA, { tex: String.raw`\theta_0`, key: "soundbeam_theta0", unit: "°" }, WAVE, D],
  },
  direction: {
    tex: String.raw`\begin{aligned} \sin\theta &= \frac{c\,\tau}{d} \\ \tau &= 250\ \text{µs} \\ d &= 17.15\ \text{cm} \end{aligned}`,
    symbols: [
      THETA,
      { tex: "c", key: "soundbeam_c", unit: "m/s" },
      { tex: String.raw`\tau`, key: "soundbeam_tau", unit: "µs" },
      D,
    ],
  },
  silence: {
    tex: String.raw`\begin{gathered} \sin\theta = \frac{\lambda}{N d} \\ N = 8, \quad \frac{\lambda}{d} = 2 \end{gathered}`,
    symbols: [THETA, WAVE, { tex: "N", key: "soundbeam_N" }, D],
  },
  sidebeam: {
    tex: String.raw`L \approx -13\ \text{dB}`,
    symbols: [{ tex: "L", key: "soundbeam_L", unit: "dB" }],
  },
  eight: {
    tex: String.raw`\Delta L = 20 \log_{10} \frac{p_1}{p_2}, \qquad \frac{p_1}{p_2} = 8`,
    symbols: [
      { tex: String.raw`\Delta L`, key: "soundbeam_dL", unit: "dB" },
      { tex: "p_1", key: "soundbeam_p1", unit: "Pa" },
      { tex: "p_2", key: "soundbeam_p2", unit: "Pa" },
    ],
  },
});
