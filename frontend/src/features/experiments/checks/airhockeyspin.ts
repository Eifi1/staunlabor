import { exhibitChecks } from "../check-types";
import cases from "./airhockeyspin.json";

const FLIGHT = { tex: "v", key: "airhockeyspin_v", unit: "m/s" };
const MASS = { tex: "m", key: "airhockeyspin_m", unit: "kg" };
const WIDTH = { tex: "B", key: "airhockeyspin_B", unit: "m" };
const BESIDE = { tex: "b", key: "airhockeyspin_b", unit: "m" };
const HAMMER = { tex: "M", key: "airhockeyspin_M", unit: "kg" };
const COMING = { tex: "u", key: "airhockeyspin_u", unit: "m/s" };
const BOUNCE = { tex: "e", key: "airhockeyspin_e" };

export const CHECKS = exhibitChecks(cases, {
  same: {
    tex: String.raw`\begin{gathered} J = \frac{(1 + e)\,u}{1/M + 1/m} \\[4pt] v = \frac{J}{m} \end{gathered}`,
    symbols: [{ tex: "J", key: "airhockeyspin_J", unit: "N·s" }, BOUNCE, COMING, HAMMER, MASS, FLIGHT],
  },
  three: {
    tex: String.raw`\frac{E_r}{E_v} = \frac{12\,b^2}{B^2} = 3, \quad b = \frac{B}{2}`,
    symbols: [
      { tex: "E_r", key: "airhockeyspin_Er", unit: "J" },
      { tex: "E_v", key: "airhockeyspin_Ev", unit: "J" },
      BESIDE,
      WIDTH,
    ],
  },
  disc: {
    tex: String.raw`\varphi = \frac{2\,s}{R} \cdot \frac{180^\circ}{\pi}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "airhockeyspin_phi", unit: "°" },
      { tex: "s", key: "airhockeyspin_s", unit: "m" },
      { tex: "R", key: "airhockeyspin_R", unit: "m" },
    ],
  },
  lump: {
    tex: String.raw`m_b = \frac{m\,I}{I + m\,b^2} = \frac{m}{1 + 3}`,
    symbols: [
      { tex: "m_b", key: "airhockeyspin_mb", unit: "kg" },
      MASS,
      { tex: "I", key: "airhockeyspin_I", unit: "kg·m²" },
      BESIDE,
    ],
  },
  still: {
    tex: String.raw`v - \omega\,\frac{B}{2} = 0, \quad b = \frac{B}{6}`,
    symbols: [FLIGHT, { tex: String.raw`\omega`, key: "airhockeyspin_omega", unit: "rad/s" }, WIDTH, BESIDE],
  },
  ball: {
    tex: String.raw`v = \frac{(1 + e)\,u}{1 + 12\,b^2/B^2 + m/M}`,
    symbols: [FLIGHT, BOUNCE, COMING, BESIDE, WIDTH, MASS, HAMMER],
  },
});
