import { exhibitChecks } from "../check-types";
import cases from "./karate.json";

const F = { tex: "F", key: "karate_F", unit: "N" };
const D = { tex: "D", key: "karate_D", unit: "m" };
const M = { tex: "M", key: "karate_M", unit: "kg" };
const HAND = { tex: "m", key: "karate_m", unit: "kg" };
const V = { tex: "v", key: "karate_v", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  centre: {
    tex: String.raw`F = 977\ \text{N}`,
    symbols: [F],
  },
  work: {
    tex: String.raw`\begin{aligned} U &= \tfrac{1}{2}\,F\,D \\ &= \tfrac{1}{2}\cdot 500\ \text{N}\cdot 0.01\ \text{m} \end{aligned}`,
    symbols: [{ tex: "U", key: "karate_U", unit: "J" }, F, D],
  },
  thick: {
    tex: String.raw`\begin{aligned} F &= \frac{2\,\sigma\,b\,d^2}{3\,L} \\ \frac{F_2}{F_1} &= \left(\frac{d_2}{d_1}\right)^2 \end{aligned}`,
    symbols: [
      F,
      { tex: String.raw`\sigma`, key: "karate_sigma", unit: "Pa" },
      { tex: "b", key: "karate_b", unit: "m" },
      { tex: "d", key: "karate_d", unit: "m" },
      { tex: "L", key: "karate_L", unit: "m" },
    ],
  },
  knock: {
    tex: String.raw`\begin{gathered} Q = \frac{m\,M}{m + M}\cdot\frac{v^2}{2} \\ M = 2\,\varrho\,b\,L\,d \\ {}\cdot \int_0^{1/2} \! (3s - 4s^3)^2\,\mathrm{d}s \end{gathered}`,
    symbols: [
      { tex: "Q", key: "karate_Q", unit: "J" },
      HAND,
      M,
      V,
      { tex: String.raw`\varrho`, key: "karate_rho", unit: "kg/m³" },
      { tex: "b", key: "karate_b", unit: "m" },
      { tex: "L", key: "karate_L", unit: "m" },
      { tex: "d", key: "karate_d", unit: "m" },
      { tex: "s", key: "karate_s" },
    ],
  },
  least: {
    tex: String.raw`\begin{gathered} \frac{m\,v^2}{2}\cdot\frac{m}{m + M} = \tfrac{1}{2}\,F\,D \\ v = \frac{\sqrt{F\,D\,(m + M)}}{m} \end{gathered}`,
    symbols: [V, HAND, M, F, D],
  },
  press: {
    tex: String.raw`P\,D = \tfrac{1}{2}\,F\,D \;\Rightarrow\; P = \tfrac{1}{2}\,F`,
    symbols: [{ tex: "P", key: "karate_P", unit: "N" }, F, D],
  },
});
