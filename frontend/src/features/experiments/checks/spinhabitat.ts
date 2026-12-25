import { exhibitChecks } from "../check-types";
import cases from "./spinhabitat.json";

export const CHECKS = exhibitChecks(cases, {
  four_turns: {
    tex: String.raw`\begin{gathered} \frac{a}{g} = \frac{\Omega^2 R}{g}, \quad \Omega = \frac{2\pi\,n}{60} \\ n = 4, \quad R = 56\ \text{m} \end{gathered}`,
    symbols: [
      { tex: "a", key: "spinhabitat_a", unit: "m/s²" },
      { tex: "g", key: "spinhabitat_g", unit: "m/s²" },
      { tex: String.raw`\Omega`, key: "spinhabitat_Omega", unit: "rad/s" },
      { tex: "n", key: "spinhabitat_n", unit: "1/min" },
      { tex: "R", key: "spinhabitat_R", unit: "m" },
    ],
  },
  two_turns: {
    tex: String.raw`R_1 = \frac{g}{\Omega^2}, \quad \Omega = \frac{2\pi \cdot 2}{60}`,
    symbols: [
      { tex: "R_1", key: "spinhabitat_R1", unit: "m" },
      { tex: "g", key: "spinhabitat_g", unit: "m/s²" },
      { tex: String.raw`\Omega`, key: "spinhabitat_Omega", unit: "rad/s" },
    ],
  },
  wheel: {
    tex: String.raw`a = \left(\frac{2\pi \cdot 3}{60}\right)^{2} \cdot \frac{76\ \text{m}}{2}`,
    symbols: [{ tex: "a", key: "spinhabitat_a", unit: "m/s²" }],
  },
  hopping: {
    tex: String.raw`\begin{gathered} u = 10 \cdot \frac{\tan\varphi - \varphi}{2\pi} \\ \cos\varphi = 1 - \frac{h}{R} \end{gathered}`,
    symbols: [
      { tex: "u", key: "spinhabitat_u" },
      { tex: String.raw`\varphi`, key: "spinhabitat_phi", unit: "rad" },
      { tex: "h", key: "spinhabitat_h", unit: "m" },
      { tex: "R", key: "spinhabitat_R", unit: "m" },
    ],
  },
  forces: {
    tex: String.raw`\ddot{\vec r} = \Omega^2\,\vec r - 2\,\vec\Omega \times \dot{\vec r}`,
    symbols: [
      { tex: String.raw`\vec r`, key: "spinhabitat_r", unit: "m" },
      { tex: String.raw`\Omega`, key: "spinhabitat_Omega", unit: "rad/s" },
    ],
  },
  head: {
    tex: String.raw`\frac{a - a_H}{a} = \frac{H}{R}`,
    symbols: [
      { tex: "a", key: "spinhabitat_a", unit: "m/s²" },
      { tex: "a_H", key: "spinhabitat_aH", unit: "m/s²" },
      { tex: "H", key: "spinhabitat_H", unit: "m" },
      { tex: "R", key: "spinhabitat_R", unit: "m" },
    ],
  },
});
