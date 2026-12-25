import { exhibitChecks } from "../check-types";
import cases from "./supercooling.json";

const LIQUID = { tex: "u", key: "supercooling_u" };
const COLD = { tex: String.raw`\Delta T`, key: "supercooling_dT", unit: "K" };
const TIME = { tex: "t", key: "supercooling_t", unit: "s" };
const HEAT = { tex: "L", key: "supercooling_L", unit: "J/kg" };

export const CHECKS = exhibitChecks(cases, {
  middle: {
    tex: String.raw`\begin{gathered} u = 0.139 \\ \Delta T = 5.1\ \text{K} \\ t = 4000\ \text{s} \end{gathered}`,
    symbols: [LIQUID, COLD, TIME],
  },
  held: {
    tex: String.raw`\begin{gathered} u = 0.383 \\ \Delta T = 4.9 \pm 0.1\ \text{K} \\ t = 3600\ \text{s} \end{gathered}`,
    symbols: [LIQUID, COLD, TIME],
  },
  cooled: {
    tex: String.raw`\begin{gathered} u = \tfrac{1}{2} \\ \Delta T = 13.78 \pm 1.4\ \text{K} \end{gathered}`,
    symbols: [LIQUID, COLD],
  },
  radius: {
    tex: String.raw`\begin{gathered} r^* = 4\ \text{nm} \\ \Delta T = 15\ \text{K} \end{gathered}`,
    symbols: [{ tex: "r^*", key: "supercooling_r", unit: "m" }, COLD],
  },
  hill: {
    tex: String.raw`\begin{aligned} \frac{\Delta G^*}{k_B T} &= \frac{16\pi\,\gamma^3}{3\,\Delta g^2\,k_B T} \\ \Delta g &= L\,\rho\,\frac{8\ \text{K}}{273.15\ \text{K}} \end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta G^*`, key: "supercooling_dG", unit: "J" },
      { tex: String.raw`k_B T`, key: "supercooling_kT", unit: "J" },
      { tex: String.raw`\gamma`, key: "supercooling_gamma", unit: "J/m²" },
      { tex: String.raw`\Delta g`, key: "supercooling_dg", unit: "J/m³" },
      HEAT,
      { tex: String.raw`\rho`, key: "supercooling_rho", unit: "kg/m³" },
    ],
  },
  ice: {
    tex: String.raw`x = \frac{c \cdot 8\ \text{K}}{L}`,
    symbols: [{ tex: "x", key: "supercooling_x" }, { tex: "c", key: "supercooling_c", unit: "J/(kg·K)" }, HEAT],
  },
});
