import { exhibitChecks } from "../check-types";
import cases from "./fireworks.json";

const V = { tex: "v", key: "fireworks_v", unit: "m/s" };
const K = { tex: "k", key: "fireworks_k", unit: "1/m" };
const T = { tex: "T", key: "fireworks_T", unit: "s" };
const B = { tex: "B", key: "fireworks_B", unit: "m" };
const G = { tex: "g", key: "fireworks_g", unit: "m/s²" };

export const CHECKS = exhibitChecks(cases, {
  speed: {
    tex: String.raw`v = \frac{\mathrm{e}^{\,k\,B/2} - 1}{k\,T}`,
    symbols: [V, K, B, T],
  },
  pull: {
    tex: String.raw`K = \tfrac12\,\rho\,C_\mathrm{D}`,
    symbols: [
      { tex: "K", key: "fireworks_pull", unit: "kg/m³" },
      { tex: String.raw`\rho`, key: "fireworks_rho", unit: "kg/m³" },
      { tex: String.raw`C_\mathrm{D}`, key: "fireworks_CD" },
    ],
  },
  shot: {
    tex: String.raw`h = \frac{1}{2\,k}\,\ln\!\left(1 + \frac{k\,v^2}{g}\right)`,
    symbols: [{ tex: "h", key: "fireworks_h", unit: "m" }, K, V, G],
  },
  width: {
    tex: String.raw`B = 2\,v\,T`,
    symbols: [B, V, T],
  },
  fall: {
    tex: String.raw`s = \tfrac12\,g\,T^2`,
    symbols: [{ tex: "s", key: "fireworks_s", unit: "m" }, G, T],
  },
  drift: {
    tex: String.raw`d = u\,T`,
    symbols: [{ tex: "d", key: "fireworks_d", unit: "m" }, { tex: "u", key: "fireworks_u", unit: "m/s" }, T],
  },
});
