import { exhibitChecks } from "../check-types";
import cases from "./chandler.json";

const T = { tex: "T", key: "chandler_T", unit: "d" };
const RIGID = { tex: "T_0", key: "chandler_T0", unit: "d" };

export const CHECKS = exhibitChecks(cases, {
  euler: {
    tex: String.raw`T_0 = \frac{A}{C - A}\,d \approx 305\ \text{d}`,
    symbols: [
      RIGID,
      { tex: "A", key: "chandler_A", unit: "kg·m²" },
      { tex: "C", key: "chandler_C", unit: "kg·m²" },
      { tex: "d", key: "chandler_d", unit: "d" },
    ],
  },
  closest: {
    tex: String.raw`T = \frac{T_0}{1 - \kappa} \approx 433\ \text{d}`,
    symbols: [T, RIGID, { tex: String.raw`\kappa`, key: "chandler_kappa" }],
  },
  ground: {
    tex: String.raw`\begin{gathered} s = R\,\varphi \\ \varphi = 0.1'' = \frac{0.1}{3600}\cdot\frac{\pi}{180} \end{gathered}`,
    symbols: [
      { tex: "s", key: "chandler_s", unit: "m" },
      { tex: "R", key: "chandler_R", unit: "m" },
      { tex: String.raw`\varphi`, key: "chandler_phi", unit: "rad" },
    ],
  },
  size: {
    tex: String.raw`\varphi = \frac{a}{R} = 0.15'' \pm 0.05''`,
    symbols: [
      { tex: String.raw`\varphi`, key: "chandler_phi", unit: "″" },
      { tex: "a", key: "chandler_a", unit: "m" },
      { tex: "R", key: "chandler_R", unit: "m" },
    ],
  },
  drift: {
    tex: String.raw`\tan\lambda = \frac{u_y}{u_x}, \quad \lambda \approx 80°`,
    symbols: [
      { tex: String.raw`\lambda`, key: "chandler_lambda", unit: "°" },
      { tex: "u_x", key: "chandler_ux", unit: "m/a" },
      { tex: "u_y", key: "chandler_uy", unit: "m/a" },
    ],
  },
  beat: {
    tex: String.raw`\begin{gathered} \frac{1}{S} = \frac{1}{Y} - \frac{1}{T} \\ \frac{S}{Y} = \frac{T}{T - Y} = \frac{433}{433 - 365.25} \end{gathered}`,
    symbols: [{ tex: "S", key: "chandler_S", unit: "a" }, { tex: "Y", key: "chandler_Y", unit: "d" }, T],
  },
});
