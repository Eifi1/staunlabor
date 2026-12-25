import { exhibitChecks } from "../check-types";
import cases from "./fpu.json";

const SHARE = { tex: "e_1", key: "fpu_e1" };
const COUNT = { tex: "N", key: "fpu_N" };
const UNEVEN = { tex: String.raw`\alpha`, key: "fpu_alpha" };

export const CHECKS = exhibitChecks(cases, {
  even: {
    tex: String.raw`\alpha = 0 \;\Rightarrow\; e_1 = 1`,
    symbols: [UNEVEN, SHARE],
  },
  start: {
    tex: String.raw`E = A^2\,N \sin^2\frac{\pi}{2N}`,
    symbols: [{ tex: "E", key: "fpu_E" }, { tex: "A", key: "fpu_A" }, COUNT],
  },
  second: {
    tex: String.raw`e_2 = \frac{E_2}{E_1(0)} = \frac{265}{300}`,
    symbols: [
      { tex: "e_2", key: "fpu_e2" },
      { tex: "E_2", key: "fpu_E2" },
      { tex: "E_1(0)", key: "fpu_E1" },
    ],
  },
  maniac: {
    tex: String.raw`\begin{gathered} \delta^2 = \tfrac{1}{8} \\ n = 157 \end{gathered}`,
    symbols: [
      { tex: String.raw`\delta`, key: "fpu_delta" },
      { tex: "n", key: "fpu_n" },
    ],
  },
  toda: {
    tex: String.raw`n = \frac{3}{\pi^{3/2}\sqrt{2}}\,\frac{N^{3/2}}{\sqrt{\alpha}}`,
    symbols: [{ tex: "n", key: "fpu_n" }, COUNT, UNEVEN],
  },
  short: {
    tex: String.raw`\begin{gathered} n = \frac{T_R\,\omega_1}{2\pi} \\ \omega_1 = 2\sin\frac{\pi}{2N} \end{gathered}`,
    symbols: [
      { tex: "n", key: "fpu_n" },
      { tex: "T_R", key: "fpu_TR" },
      { tex: String.raw`\omega_1`, key: "fpu_omega1" },
      COUNT,
    ],
  },
});
