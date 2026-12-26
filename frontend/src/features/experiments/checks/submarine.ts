import { exhibitChecks } from "../check-types";
import cases from "./submarine.json";
import { G } from "./symbols";

const DM = { tex: String.raw`\Delta m`, key: "submarine_dm", unit: "kg" };
const C = { tex: "c", key: "submarine_c", unit: "kg/m" };
const S = { tex: "s", key: "submarine_s", unit: "kg/m" };
const K = { tex: "K", key: "submarine_K", unit: "m³" };
const RHO = { tex: String.raw`\Delta\varrho`, key: "submarine_drho", unit: "kg/m³" };
const H = { tex: "h", key: "submarine_h", unit: "m" };
const I = { tex: "I", key: "submarine_I", unit: "kg" };
const B = { tex: "b", key: "submarine_b", unit: "N·s²/m²" };
const V = { tex: "v", key: "submarine_v", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  water: {
    tex: String.raw`\Delta m = c\,\Delta z`,
    symbols: [DM, C, { tex: String.raw`\Delta z`, key: "submarine_dz", unit: "m" }],
  },
  layer: {
    tex: String.raw`\Delta m = K\,\Delta\varrho`,
    symbols: [DM, K, RHO],
  },
  sinking: {
    tex: String.raw`v = \sqrt{\frac{\Delta m\,g}{b}}`,
    symbols: [V, DM, G, B],
  },
  doubling: {
    tex: String.raw`t_2 = \ln 2\,\sqrt{\frac{I}{(s - c)\,g}}`,
    symbols: [{ tex: "t_2", key: "submarine_t2", unit: "s" }, I, S, C, G],
  },
  swing: {
    tex: String.raw`\begin{gathered} T = 2\pi\,\sqrt{\frac{I}{k\,g}} \\ k = \frac{K\,\Delta\varrho}{h} - (s - c) \end{gathered}`,
    symbols: [
      { tex: "T", key: "submarine_T", unit: "s" },
      I,
      { tex: "k", key: "submarine_k", unit: "kg/m" },
      G,
      K,
      RHO,
      H,
      S,
      C,
    ],
  },
  speed: {
    tex: String.raw`\begin{aligned} v^2 = {} & \frac{(s - c)\,g}{b}\,\Bigl[x - \tfrac{1}{\beta} \\ & - \bigl(x_0 - \tfrac{1}{\beta}\bigr)\,e^{-\beta (x - x_0)}\Bigr] \\ \beta = {} & \frac{2\,b}{I} \end{aligned}`,
    symbols: [
      V,
      S,
      C,
      G,
      B,
      { tex: "x", key: "submarine_x", unit: "m" },
      { tex: "x_0", key: "submarine_x0", unit: "m" },
      { tex: String.raw`\beta`, key: "submarine_beta", unit: "1/m" },
      I,
    ],
  },
});
