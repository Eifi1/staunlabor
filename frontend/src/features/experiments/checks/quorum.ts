import { exhibitChecks } from "../check-types";
import cases from "./quorum.json";

const SIGNAL = { tex: "x", key: "quorum_x", unit: "nmol/l" };
const MAKE = { tex: "a", key: "quorum_a", unit: "nmol/(l·h)" };
const NUMBER = { tex: "N", key: "quorum_N" };
const EXCHANGE = { tex: String.raw`\gamma`, key: "quorum_g", unit: "1/h" };
const AMPLIFIED = { tex: "b", key: "quorum_b" };
const LIGHT = { tex: "h", key: "quorum_h" };
const TIME = { tex: "t", key: "quorum_t", unit: "h" };

export const CHECKS = exhibitChecks(cases, {
  culture: {
    tex: String.raw`x \approx \frac{a\,N}{r}`,
    symbols: [SIGNAL, MAKE, NUMBER, { tex: "r", key: "quorum_r", unit: "1/h" }],
  },
  tenfold: {
    tex: String.raw`1 + b = 10`,
    symbols: [AMPLIFIED],
  },
  on: {
    tex: String.raw`\begin{gathered} N_\text{on} = \max_x N(x) \\ N(x) = \frac{\gamma\,x}{a\,(1 + b\,h(x))} \end{gathered}`,
    symbols: [
      { tex: String.raw`N_\text{on}`, key: "quorum_Non" },
      { ...NUMBER, tex: "N(x)", key: "quorum_Nx" },
      EXCHANGE,
      SIGNAL,
      MAKE,
      AMPLIFIED,
      LIGHT,
    ],
  },
  off: {
    tex: String.raw`\begin{gathered} N_\text{off} = \min_x N(x) \\ N(x) = \frac{\gamma\,x}{a\,(1 + b\,h(x))} \end{gathered}`,
    symbols: [
      { tex: String.raw`N_\text{off}`, key: "quorum_Noff" },
      { ...NUMBER, tex: "N(x)", key: "quorum_Nx" },
      EXCHANGE,
      SIGNAL,
      MAKE,
      AMPLIFIED,
      LIGHT,
    ],
  },
  room: {
    tex: String.raw`d = \frac{100\ \text{µm}}{\sqrt[3]{N_\text{on}}}`,
    symbols: [
      { tex: "d", key: "quorum_d", unit: "µm" },
      { tex: String.raw`N_\text{on}`, key: "quorum_Non" },
    ],
  },
  fill: {
    tex: String.raw`x = \frac{a\,N}{\gamma}\,\bigl(1 - e^{-\gamma t}\bigr)`,
    symbols: [SIGNAL, MAKE, NUMBER, EXCHANGE, TIME],
  },
});
