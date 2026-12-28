import { exhibitChecks } from "../check-types";
import cases from "./dancingpair.json";

const R1 = { tex: "r_1", key: "dancingpair_r1", unit: "km" };
const A = { tex: "a", key: "dancingpair_a", unit: "km" };
const M1 = { tex: "m_1", key: "dancingpair_m1", unit: "kg" };
const M2 = { tex: "m_2", key: "dancingpair_m2", unit: "kg" };

/** The four pairs' formula, the same for each. */
const POINT = { tex: String.raw`r_1 = a\,\frac{m_2}{m_1 + m_2}`, symbols: [R1, A, M1, M2] };

export const CHECKS = exhibitChecks(cases, {
  pluto: POINT,
  moon: POINT,
  jupiter: POINT,
  earth: POINT,
  round: {
    tex: String.raw`T = 2\pi\sqrt{\frac{a^3}{G\,(m_1 + m_2)}}`,
    symbols: [
      { tex: "T", key: "dancingpair_T", unit: "s" },
      { tex: "a", key: "dancingpair_a", unit: "m" },
      { tex: "G", key: "dancingpair_G", unit: "m³/(kg·s²)" },
      M1,
      M2,
    ],
  },
  leaving: {
    tex: String.raw`\begin{gathered} \frac{r_1}{R_1} = 1 \\ \iff a = R_1\left(1 + \frac{m_1}{m_2}\right) \end{gathered}`,
    symbols: [R1, { tex: "R_1", key: "dancingpair_Rbig", unit: "km" }, A, M1, M2],
  },
});
