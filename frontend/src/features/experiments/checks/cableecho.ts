import { exhibitChecks } from "../check-types";
import cases from "./cableecho.json";

const READING_A = { tex: String.raw`s_\text{A}`, key: "cableecho_sA", unit: "m" };
const READING_B = { tex: String.raw`s_\text{B}`, key: "cableecho_sB", unit: "m" };
const PLACE = { tex: "d", key: "cableecho_d", unit: "m" };
const LENGTH = { tex: "L", key: "cableecho_L", unit: "m" };
const LIGHT = { tex: "c", key: "cableecho_c", unit: "m/s" };
const SPEED = { tex: "k", key: "cableecho_k" };

export const CHECKS = exhibitChecks(cases, {
  reading: {
    tex: String.raw`\begin{gathered} s_\text{A} = 2050\ \text{ft} = 624.84\ \text{m} \\ d = 2000\ \text{ft} \end{gathered}`,
    symbols: [READING_A, PLACE],
  },
  corrected: {
    tex: String.raw`\begin{gathered} d = s_\text{A}\,\frac{L}{s_\text{A} + s_\text{B}} \\[4pt] s_\text{A} = 2050\ \text{ft} \\ s_\text{B} = 3075\ \text{ft}, \quad L = 5000\ \text{ft} \end{gathered}`,
    symbols: [PLACE, READING_A, READING_B, LENGTH],
  },
  time: {
    tex: String.raw`\begin{gathered} t = \frac{2\,d}{k\,c} \\[4pt] d = 1025\ \text{m}, \quad k = 0.57 \end{gathered}`,
    symbols: [{ tex: "t", key: "cableecho_t", unit: "µs" }, PLACE, SPEED, LIGHT],
  },
  joint: {
    tex: String.raw`\begin{gathered} \varrho = \frac{Z - Z_0}{Z + Z_0} \\[4pt] Z = R + Z_0 \\ R = 66\ \Omega, \quad Z_0 = 33\ \Omega \end{gathered}`,
    symbols: [
      { tex: String.raw`\varrho`, key: "cableecho_rho" },
      { tex: "Z", key: "cableecho_Z", unit: "Ω" },
      { tex: "Z_0", key: "cableecho_Z0", unit: "Ω" },
      { tex: "R", key: "cableecho_R", unit: "Ω" },
    ],
  },
  half: {
    tex: String.raw`\begin{gathered} u/u_0 = 0.5 \\ 2\,d = 6700\ \text{ft} \end{gathered}`,
    symbols: [{ tex: "u/u_0", key: "cableecho_u" }, PLACE],
  },
  blind: {
    tex: String.raw`\begin{gathered} b = 135\ \text{m} \\ w = 1\ \text{µs}, \quad k = 0.85 \end{gathered}`,
    symbols: [{ tex: "b", key: "cableecho_b", unit: "m" }, { tex: "w", key: "cableecho_w", unit: "µs" }, SPEED],
  },
});
