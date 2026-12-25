import { exhibitChecks } from "../check-types";
import cases from "./countercurrent.json";

const EPSILON = { tex: String.raw`\varepsilon`, key: "countercurrent_epsilon" };
const UNITS = { tex: "N", key: "countercurrent_N" };
const CONTACT = { tex: "k", key: "countercurrent_k", unit: "W/K" };
const STREAM = { tex: "C", key: "countercurrent_C", unit: "W/K" };
const LOSS = { tex: String.raw`\dot Q`, key: "countercurrent_Q", unit: "W" };
const FOOT = { tex: "G", key: "countercurrent_G", unit: "W/K" };
const BODY = { tex: "T_b", key: "countercurrent_Tb", unit: "°C" };
const GROUND = { tex: "T_g", key: "countercurrent_Tg", unit: "°C" };
const GIVEN = { tex: String.raw`\varphi`, key: "countercurrent_phi" };

export const CHECKS = exhibitChecks(cases, {
  half: {
    tex: String.raw`\begin{gathered} \varepsilon = \frac{1 - e^{-2N}}{2} \to \frac12 \\ N = \frac{k}{C} = 162 \end{gathered}`,
    symbols: [EPSILON, UNITS, CONTACT, STREAM],
  },
  same: {
    tex: String.raw`\begin{gathered} \varepsilon = \frac{1 - e^{-2N}}{2} \\ N = \frac{k}{C} = 0.97 \end{gathered}`,
    symbols: [EPSILON, UNITS, CONTACT, STREAM],
  },
  opposite: {
    tex: String.raw`\begin{gathered} \varepsilon = \frac{N}{1 + N} \\ N = \frac{k}{C} = 9.70 \end{gathered}`,
    symbols: [EPSILON, UNITS, CONTACT, STREAM],
  },
  apart: {
    tex: String.raw`\dot Q = C\,(T_b - T_g)\left(1 - e^{-G/C}\right)`,
    symbols: [LOSS, STREAM, BODY, GROUND, FOOT],
  },
  loop: {
    tex: String.raw`\begin{aligned} T_a &\leftarrow T_b - \varepsilon\,(T_b - T_v) \\ T_v &\leftarrow T_g + (1 - \varphi)(T_a - T_g) \\ \dot Q &= C\,(T_a - T_v) \end{aligned}`,
    symbols: [
      { tex: "T_a", key: "countercurrent_Ta", unit: "°C" },
      { tex: "T_v", key: "countercurrent_Tv", unit: "°C" },
      BODY,
      GROUND,
      EPSILON,
      GIVEN,
      STREAM,
      LOSS,
    ],
  },
});
