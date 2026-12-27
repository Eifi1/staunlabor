import { exhibitChecks } from "../check-types";
import cases from "./condensing.json";

const P = { tex: "p", key: "condensing_p", unit: "bar" };
const V = { tex: "v", key: "condensing_v", unit: "l/mol" };
const T = { tex: "T", key: "condensing_T", unit: "K" };
const R = { tex: "R", key: "condensing_R", unit: "J/(mol·K)" };
const A = { tex: "a", key: "condensing_a", unit: "l²·bar/mol²" };
const B = { tex: "b", key: "condensing_b", unit: "l/mol" };

export const CHECKS = exhibitChecks(cases, {
  squeezed: {
    tex: String.raw`\begin{gathered} p = 74.6\ \text{bar} \\ T = 180\ \text{K} \\ v = 0.1301\ \text{l/mol} \end{gathered}`,
    symbols: [P, T, V],
  },
  thin: {
    tex: String.raw`\begin{gathered} p = 7.55\ \text{bar} \\ T = 120\ \text{K} \\ v = 1.1762\ \text{l/mol} \end{gathered}`,
    symbols: [P, T, V],
  },
  virial: {
    tex: String.raw`\begin{gathered} p = \frac{RT}{v}\left(1 + \frac{B_2}{v}\right) \\ B_2 = -2\pi N_A \times \\ \int_0^\infty \left(e^{-V/kT} - 1\right) r^2\,dr \end{gathered}`,
    symbols: [
      P,
      V,
      T,
      R,
      { tex: "B_2", key: "condensing_B2", unit: "l/mol" },
      { tex: "N_A", key: "condensing_NA", unit: "1/mol" },
      { tex: "V", key: "condensing_V", unit: "J" },
      { tex: "k", key: "condensing_k", unit: "J/K" },
      { tex: "r", key: "condensing_r", unit: "m" },
    ],
  },
  andrews: {
    tex: String.raw`T_c = \frac{8a}{27 R b}`,
    symbols: [{ tex: "T_c", key: "condensing_Tc", unit: "K" }, A, B, R],
  },
  pressure: {
    tex: String.raw`p_c = \frac{a}{27 b^2}`,
    symbols: [{ tex: "p_c", key: "condensing_pc", unit: "bar" }, A, B],
  },
  line: {
    tex: String.raw`\begin{gathered} \int_{v_1}^{v_2} p\,dv = p_s\,(v_2 - v_1) \\ T = 273.15\ \text{K} \end{gathered}`,
    symbols: [
      { tex: "p_s", key: "condensing_ps", unit: "bar" },
      P,
      V,
      { tex: "v_1", key: "condensing_v1", unit: "l/mol" },
      { tex: "v_2", key: "condensing_v2", unit: "l/mol" },
      T,
    ],
  },
});
