import { exhibitChecks } from "../check-types";
import cases from "./upwardstem.json";

const BETA = { tex: String.raw`\beta`, key: "upwardstem_beta", unit: "rad/(cm·h)" };
const GAMMA = { tex: String.raw`\gamma`, key: "upwardstem_gamma", unit: "1/h" };
const LENGTH = { tex: "L", key: "upwardstem_L", unit: "cm" };
const FIRST = { tex: "A_0", key: "upwardstem_A0", unit: "°" };
const BENDING = { tex: "B", key: "upwardstem_B" };

export const CHECKS = exhibitChecks(cases, {
  sine: {
    tex: String.raw`\begin{aligned} \omega &= \beta\,L\,\sin A_0 \\ &= 0.2 \cdot 5 \cdot \sin 30^\circ \end{aligned}`,
    symbols: [{ tex: String.raw`\omega`, key: "upwardstem_omega", unit: "°/h" }, BETA, LENGTH, FIRST],
  },
  bessel: {
    tex: String.raw`\begin{gathered} A = A_0\,J_0\bigl(2\sqrt{\beta\,t\,L}\bigr) \\ 2\sqrt{\beta\,t_1 L} = 2.4048 \end{gathered}`,
    symbols: [
      { tex: "A", key: "upwardstem_A", unit: "°" },
      FIRST,
      { tex: "J_0", key: "upwardstem_J0" },
      BETA,
      { tex: "t", key: "upwardstem_t", unit: "h" },
      LENGTH,
      { tex: "t_1", key: "upwardstem_t1", unit: "h" },
    ],
  },
  rest: {
    tex: String.raw`A_f = A_0\,e^{-\beta L/\gamma} = 5^\circ \cdot e^{-2}`,
    symbols: [{ tex: "A_f", key: "upwardstem_Af", unit: "°" }, FIRST, BETA, LENGTH, GAMMA],
  },
  over: {
    tex: String.raw`B = \frac{\beta\,L}{\gamma} = 2.8`,
    symbols: [BENDING, BETA, LENGTH, GAMMA],
  },
  ess: {
    tex: String.raw`B = \frac{\beta\,L}{\gamma} = 3.9`,
    symbols: [BENDING, BETA, LENGTH, GAMMA],
  },
  disc: {
    tex: String.raw`\frac{K_{24}}{K_2} = e^{-\gamma\,(24 - 2)\,\text{h}} = e^{-2.2}`,
    symbols: [
      { tex: "K_2", key: "upwardstem_K2", unit: "°" },
      { tex: "K_{24}", key: "upwardstem_K24", unit: "°" },
      GAMMA,
    ],
  },
});
