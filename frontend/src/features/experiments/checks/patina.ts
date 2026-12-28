import { exhibitChecks } from "../check-types";
import cases from "./patina.json";

const C = { tex: "C", key: "patina_C", unit: "µm" };
const A = { tex: "A", key: "patina_A", unit: "µm" };
const n = { tex: "n", key: "patina_n" };
const t = { tex: "t", key: "patina_t", unit: "a" };
const r = { tex: "r", key: "patina_r", unit: "µm/a" };
const q = { tex: "q", key: "patina_q" };
const g = { tex: "g", key: "patina_g", unit: "µm" };
const swells = [
  { tex: "Z_b", key: "patina_Zb" },
  { tex: "Z_g", key: "patina_Zg" },
];

const LOSS = { tex: String.raw`C = A\,t^{\,n}`, symbols: [C, A, t, n] };
const GREEN = {
  tex: String.raw`\begin{gathered} A\,t^{\,n} - r\,t = H \\ H = \frac{g}{Z_g} + \frac{g}{q\,Z_b} \\ g = 12\ \text{µm} \end{gathered}`,
  symbols: [t, A, n, r, { tex: "H", key: "patina_H", unit: "µm" }, g, q, ...swells],
};

export const CHECKS = exhibitChecks(cases, {
  town: LOSS,
  industry: LOSS,
  layer: {
    tex: String.raw`g = \frac{q\,(A\,t^{\,n} - r\,t)}{\frac{1}{Z_b} + \frac{q}{Z_g}}`,
    symbols: [g, q, A, t, n, r, ...swells],
  },
  green: GREEN,
  old: GREEN,
  steady: {
    tex: String.raw`t^* = \left(\frac{n\,A}{r}\right)^{\frac{1}{1 - n}}`,
    symbols: [{ tex: "t^*", key: "patina_tstar", unit: "a" }, n, A, r],
  },
});
