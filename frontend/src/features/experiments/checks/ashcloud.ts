import { exhibitChecks } from "../check-types";
import cases from "./ashcloud.json";

const STEAM = { tex: "n", key: "ashcloud_n" };
const STEAM_GAS = { tex: "R", key: "ashcloud_R", unit: "J/(kg·K)" };
const HOT = { tex: "T_0", key: "ashcloud_T0", unit: "K" };
const SPEED = { tex: "u_0", key: "ashcloud_u0", unit: "m/s" };
const TOP = { tex: "H", key: "ashcloud_H", unit: "km" };
const RATE = { tex: "Q_0", key: "ashcloud_Q0", unit: "kg/s" };

export const CHECKS = exhibitChecks(cases, {
  density: {
    tex: String.raw`\frac{1}{\rho} = \frac{n\,R\,T_0}{p} + \frac{1 - n}{\rho_p}`,
    symbols: [
      { tex: String.raw`\rho`, key: "ashcloud_rho", unit: "kg/m³" },
      STEAM,
      STEAM_GAS,
      HOT,
      { tex: "p", key: "ashcloud_p", unit: "Pa" },
      { tex: String.raw`\rho_p`, key: "ashcloud_rhop", unit: "kg/m³" },
    ],
  },
  throw: {
    tex: String.raw`h = \frac{u_0^2}{2g} = \frac{350^2}{2 \cdot 9.80665}`,
    symbols: [{ tex: "h", key: "ashcloud_h", unit: "m" }, SPEED, { tex: "g", key: "ashcloud_g", unit: "m/s²" }],
  },
  floats: {
    tex: String.raw`\begin{gathered} T = \frac{a\,c_a T_a + c\,T_0 + u_0^2/2}{a\,c_a + c} \\[4pt] (a R_a + n R)\,T = (1 + a)\,R_a T_a \end{gathered}`,
    symbols: [
      { tex: "a", key: "ashcloud_a", unit: "kg" },
      { tex: "T", key: "ashcloud_T", unit: "K" },
      { tex: "T_a", key: "ashcloud_Ta", unit: "K" },
      HOT,
      SPEED,
      { tex: "c_a", key: "ashcloud_ca", unit: "J/(kg·K)" },
      { tex: "c", key: "ashcloud_c", unit: "J/(kg·K)" },
      { tex: "R_a", key: "ashcloud_Ra", unit: "J/(kg·K)" },
      STEAM_GAS,
      STEAM,
    ],
  },
  sixteen: {
    tex: String.raw`\frac{H_2}{H_1} = \left(\frac{Q_2}{Q_1}\right)^{1/4} = 16^{1/4}`,
    symbols: [
      { tex: "H_1, H_2", key: "ashcloud_H12", unit: "km" },
      { tex: "Q_1, Q_2", key: "ashcloud_Q12", unit: "kg/s" },
    ],
  },
  chichon: {
    tex: String.raw`\begin{gathered} H = 28 - 1.2 = 26.8\ \text{km} \\ Q_0 = 2.7 \cdot 10^8\ \text{kg/s} \end{gathered}`,
    symbols: [TOP, RATE],
  },
  average: {
    tex: String.raw`H = 0.345\;Q_0^{\,0.226}`,
    symbols: [TOP, RATE],
  },
});
