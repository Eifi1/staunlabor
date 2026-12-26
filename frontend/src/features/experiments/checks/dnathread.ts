import { exhibitChecks } from "../check-types";
import cases from "./dnathread.json";

const LENGTH = { tex: "L", key: "dnathread_L", unit: "m" };
const PAIRS = { tex: "N", key: "dnathread_N" };
const TURN = { tex: "h", key: "dnathread_h", unit: "m" };
const A_TURN = { tex: "z", key: "dnathread_z" };
const THICK = { tex: "d", key: "dnathread_d", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  length: { tex: String.raw`L = N\,\frac{h}{z}`, symbols: [LENGTH, PAIRS, TURN, A_TURN] },
  chromosome: { tex: String.raw`L = N\,\frac{h}{z}`, symbols: [LENGTH, PAIRS, TURN, A_TURN] },
  all: {
    tex: String.raw`k = \frac{n_c\,L}{r_E}`,
    symbols: [
      { tex: "k", key: "dnathread_k" },
      { tex: "n_c", key: "dnathread_nc" },
      LENGTH,
      { tex: "r_E", key: "dnathread_rE", unit: "m" },
    ],
  },
  discs: {
    tex: String.raw`c = \frac{N}{2}\cdot\frac{2}{8\,B}`,
    symbols: [{ tex: "c", key: "dnathread_c" }, PAIRS, { tex: "B", key: "dnathread_B", unit: "Byte" }],
  },
  share: {
    tex: String.raw`s = \frac{\pi\left(\tfrac{d}{2}\right)^2 L}{\tfrac{\pi}{6}\,D^3}`,
    symbols: [{ tex: "s", key: "dnathread_s" }, THICK, LENGTH, { tex: "D", key: "dnathread_D", unit: "m" }],
  },
  fern: {
    tex: String.raw`D_{\min} = \sqrt[3]{\frac{3\,d^2 L}{2\cdot 0.907}}`,
    symbols: [{ tex: String.raw`D_{\min}`, key: "dnathread_Dmin", unit: "m" }, THICK, LENGTH],
  },
});
