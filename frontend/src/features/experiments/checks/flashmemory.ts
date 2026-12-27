import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./flashmemory.json";

const E: CheckSymbol = { tex: "e", key: "flashmemory_e", unit: "A·s" };
const C_TOP: CheckSymbol = { tex: "C_o", key: "flashmemory_Co", unit: "F" };
const N: CheckSymbol = { tex: "N", key: "flashmemory_N" };
const WAIT: CheckSymbol = { tex: "t", key: "flashmemory_t", unit: "s" };
const AREA: CheckSymbol = { tex: "S", key: "flashmemory_S", unit: "m²" };
const FIELD: CheckSymbol = { tex: "E", key: "flashmemory_E", unit: "V/m" };
const WALL_V: CheckSymbol = { tex: "U", key: "flashmemory_U", unit: "V" };
const BARRIER: CheckSymbol = { tex: String.raw`\Phi`, key: "flashmemory_Phi", unit: "eV" };

export const CHECKS = exhibitChecks(cases, {
  shift: {
    tex: String.raw`\begin{gathered} \Delta U = \frac{e}{C_o}, \\[0.4em] C_o = 5.86 \cdot 10^{-18}\ \text{F} \end{gathered}`,
    symbols: [{ tex: String.raw`\Delta U`, key: "flashmemory_dU", unit: "V" }, E, C_TOP],
  },
  levels: {
    tex: String.raw`s = \frac{N}{2^4 - 1} = \frac{110}{15}`,
    symbols: [{ tex: "s", key: "flashmemory_s" }, N],
  },
  patent: {
    tex: String.raw`N = \frac{3\ \text{V} \cdot C_o}{e} \approx 1000`,
    symbols: [N, C_TOP, E],
  },
  thinnest: {
    tex: String.raw`d = \frac{3.5 + 4.5}{2}\ \text{nm}`,
    symbols: [{ tex: "d", key: "flashmemory_d", unit: "nm" }],
  },
  into: {
    tex: String.raw`\begin{gathered} t = \frac{e}{A\,E^2\,\mathrm{e}^{-B/E}\,S}, \\[0.4em] A = 5.32 \cdot 10^{-7}\ \tfrac{\text{A}}{\text{V}^2}, \\ B = 2.39 \cdot 10^{10}\ \tfrac{\text{V}}{\text{m}} \end{gathered}`,
    symbols: [
      WAIT,
      E,
      FIELD,
      AREA,
      { tex: "A", key: "flashmemory_A", unit: "A/V²" },
      { tex: "B", key: "flashmemory_B", unit: "V/m" },
    ],
  },
  out: {
    tex: String.raw`\begin{gathered} t = \frac{e\,b_1}{A\,E^2\,\mathrm{e}^{-B\,b_2/E}\,S}, \\[0.4em] b_1 = \left(1 - \sqrt{1 - \tfrac{eU}{\Phi}}\right)^2, \\[0.3em] b_2 = 1 - \left(1 - \tfrac{eU}{\Phi}\right)^{3/2} \end{gathered}`,
    symbols: [
      WAIT,
      E,
      { tex: "b_1, b_2", key: "flashmemory_b12" },
      WALL_V,
      BARRIER,
      FIELD,
      AREA,
      { tex: "A", key: "flashmemory_A", unit: "A/V²" },
      { tex: "B", key: "flashmemory_B", unit: "V/m" },
    ],
  },
});
