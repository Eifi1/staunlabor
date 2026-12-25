import { exhibitChecks } from "../check-types";
import cases from "./magiceye.json";

export const CHECKS = exhibitChecks(cases, {
  background: {
    tex: String.raw`\begin{gathered} s = \frac{e}{2} \ \Rightarrow\ d = \frac{D\,s}{e - s} = D \\[4pt] D = 500\ \text{mm} \end{gathered}`,
    symbols: [
      { tex: "s", key: "magiceye_s", unit: "mm" },
      { tex: "e", key: "magiceye_e", unit: "mm" },
      { tex: "d", key: "magiceye_d", unit: "mm" },
      { tex: "D", key: "magiceye_D", unit: "mm" },
    ],
  },
  near_plane: {
    tex: String.raw`\begin{aligned} s &= \frac{1 - \mu z}{2 - \mu z}\,e \\ d &= (1 - \mu z)\,D \\ \mu &= \tfrac{1}{3}, \quad z = 1 \\ D &= 500\ \text{mm} \end{aligned}`,
    symbols: [
      { tex: "s", key: "magiceye_s", unit: "mm" },
      { tex: "e", key: "magiceye_e", unit: "mm" },
      { tex: "d", key: "magiceye_d", unit: "mm" },
      { tex: "D", key: "magiceye_D", unit: "mm" },
      { tex: String.raw`\mu`, key: "magiceye_mu" },
      { tex: "z", key: "magiceye_z" },
    ],
  },
  planes: {
    tex: String.raw`\begin{gathered} N = n_0 - n_1 + 1 \\ n_0 = 80, \quad n_1 = 64 \end{gathered}`,
    symbols: [
      { tex: "N", key: "magiceye_N" },
      { tex: "n_0", key: "magiceye_n0" },
      { tex: "n_1", key: "magiceye_n1" },
    ],
  },
  crossed: {
    tex: String.raw`\begin{aligned} \frac{s}{e} &= \frac{q}{D - q} \ \Rightarrow\ q = \frac{D\,s}{e + s} \\ s &= 32.5\ \text{mm}, \quad e = 65\ \text{mm} \\ D &= 500\ \text{mm} \end{aligned}`,
    symbols: [
      { tex: "q", key: "magiceye_q", unit: "mm" },
      { tex: "s", key: "magiceye_s", unit: "mm" },
      { tex: "e", key: "magiceye_e", unit: "mm" },
      { tex: "D", key: "magiceye_D", unit: "mm" },
    ],
  },
  farther: {
    tex: String.raw`\begin{gathered} \Delta d = \mu\,D \\ \mu = \tfrac{1}{3}, \quad D = 1000\ \text{mm} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta d`, key: "magiceye_dd", unit: "mm" },
      { tex: String.raw`\mu`, key: "magiceye_mu" },
      { tex: "D", key: "magiceye_D", unit: "mm" },
    ],
  },
  copy: {
    tex: String.raw`c(x) = c(x - 64)`,
    symbols: [
      { tex: "c", key: "magiceye_c" },
      { tex: "x", key: "magiceye_x" },
    ],
  },
});
