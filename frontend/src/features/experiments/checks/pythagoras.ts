import { exhibitChecks } from "../check-types";
import cases from "./pythagoras.json";

const a = { tex: "a", key: "pythagoras_a", unit: "cm" };
const b = { tex: "b", key: "pythagoras_b", unit: "cm" };
const c = { tex: "c", key: "pythagoras_c", unit: "cm" };
const V = { tex: "V", key: "pythagoras_V", unit: "cm³" };
const d = { tex: "d", key: "pythagoras_d", unit: "cm" };

export const CHECKS = exhibitChecks(cases, {
  triple: {
    tex: String.raw`c = \sqrt{a^2 + b^2} = \sqrt{20^2 + 21^2}`,
    symbols: [c, a, b],
  },
  tablet: {
    tex: String.raw`c = 42 + \frac{25}{60} + \frac{35}{3600}`,
    symbols: [c],
  },
  acute: {
    tex: String.raw`c = \sqrt{a^2 + b^2 - 2ab\cos\gamma}`,
    symbols: [c, a, b, { tex: String.raw`\gamma`, key: "pythagoras_gamma", unit: "°" }],
  },
  triangles: {
    tex: String.raw`A = \frac{\sqrt{3}}{4}\,c^2`,
    symbols: [{ tex: "A", key: "pythagoras_A", unit: "cm²" }, c],
  },
  poured: {
    tex: String.raw`V = c^2\,d`,
    symbols: [V, c, d],
  },
  strips: {
    tex: String.raw`V = (a + b - c)\,s\,d`,
    symbols: [V, a, b, c, { tex: "s", key: "pythagoras_s", unit: "cm" }, d],
  },
});
