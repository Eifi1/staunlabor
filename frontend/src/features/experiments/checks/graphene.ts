import { exhibitChecks } from "../check-types";
import cases from "./graphene.json";

const THROUGH = { tex: "T", key: "graphene_T" };
const ALPHA = { tex: String.raw`\alpha`, key: "graphene_alpha" };
const LAYERS = { tex: "N", key: "graphene_N" };

export const CHECKS = exhibitChecks(cases, {
  through: {
    tex: String.raw`T = \Bigl(1 + \frac{\pi\alpha}{2}\Bigr)^{-2}`,
    symbols: [THROUGH, ALPHA],
  },
  swallowed: {
    tex: String.raw`A = \frac{\pi\alpha}{(1 + \pi\alpha/2)^2}`,
    symbols: [{ tex: "A", key: "graphene_A" }, ALPHA],
  },
  mass: {
    tex: String.raw`m = \frac{4\,m_C}{3\sqrt{3}\,a^2}`,
    symbols: [
      { tex: "m", key: "graphene_m", unit: "mg/m²" },
      { tex: "m_C", key: "graphene_mC", unit: "mg" },
      { tex: "a", key: "graphene_a", unit: "m" },
    ],
  },
  five: {
    tex: String.raw`T = \Bigl(1 + \frac{N\pi\alpha}{2}\Bigr)^{-2}`,
    symbols: [THROUGH, LAYERS, ALPHA],
  },
  half: {
    tex: String.raw`\Bigl(1 + \frac{N\pi\alpha}{2}\Bigr)^2 > 2`,
    symbols: [LAYERS, ALPHA],
  },
  graphite: {
    tex: String.raw`R = \frac{(n - 1)^2 + k^2}{(n + 1)^2 + k^2}`,
    symbols: [
      { tex: "R", key: "graphene_R" },
      { tex: "n", key: "graphene_n" },
      { tex: "k", key: "graphene_k" },
    ],
  },
});
