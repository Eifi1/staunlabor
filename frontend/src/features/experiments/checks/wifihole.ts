import { exhibitChecks } from "../check-types";
import cases from "./wifihole.json";

export const CHECKS = exhibitChecks(cases, {
  wavelength: {
    tex: String.raw`\lambda = \frac{c}{f} = \frac{299\,792\,458\ \text{m/s}}{2437\ \text{MHz}}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "wifihole_lambda", unit: "m" },
      { tex: "c", key: "wifihole_c", unit: "m/s" },
      { tex: "f", key: "wifihole_f", unit: "Hz" },
    ],
  },
  half: {
    tex: String.raw`\Delta = \frac{\lambda}{2}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "wifihole_Delta", unit: "m" },
      { tex: String.raw`\lambda`, key: "wifihole_lambda", unit: "m" },
    ],
  },
  free: {
    tex: String.raw`\begin{gathered} P = P_0 - L \\ L = 20\,\lg d + 20\,\lg f + 92.45 \\ P_0 = 20\ \text{dBm} \\ d = 0.00359, \quad f = 2.437 \end{gathered}`,
    symbols: [
      { tex: "P", key: "wifihole_P", unit: "dBm" },
      { tex: "P_0", key: "wifihole_P0", unit: "dBm" },
      { tex: "L", key: "wifihole_L", unit: "dB" },
      { tex: "d", key: "wifihole_d", unit: "km" },
      { tex: "f", key: "wifihole_f", unit: "GHz" },
    ],
  },
  concrete: {
    tex: String.raw`|\rho| = \frac{\sqrt{\varepsilon} - 1}{\sqrt{\varepsilon} + 1}, \qquad \varepsilon = 5.24`,
    symbols: [
      { tex: String.raw`\rho`, key: "wifihole_rho" },
      { tex: String.raw`\varepsilon`, key: "wifihole_epsilon" },
    ],
  },
  two: {
    tex: String.raw`\begin{gathered} S^2 = 1 + a^2 - 2a\cos\varphi \\ a = |\rho|\,\frac{r_0}{r_1}, \quad \varphi = 2\pi\,\frac{r_1 - r_0}{\lambda} \\ r_0 = 3.59\ \text{m}, \quad r_1 = 5.41\ \text{m} \end{gathered}`,
    symbols: [
      { tex: "S", key: "wifihole_S" },
      { tex: "a", key: "wifihole_a" },
      { tex: String.raw`\varphi`, key: "wifihole_phi", unit: "rad" },
      { tex: String.raw`\rho`, key: "wifihole_rho" },
      { tex: "r_0, r_1", key: "wifihole_r", unit: "m" },
      { tex: String.raw`\lambda`, key: "wifihole_lambda", unit: "m" },
    ],
  },
  thirteen: {
    tex: String.raw`\begin{gathered} x \to -x, \quad x \to 2\,l - x \\ y \to -y, \quad y \to 2\,b - y \\ l = 5\ \text{m}, \quad b = 4\ \text{m} \end{gathered}`,
    symbols: [
      { tex: "x, y", key: "wifihole_xy", unit: "m" },
      { tex: "l, b", key: "wifihole_lb", unit: "m" },
    ],
  },
});
