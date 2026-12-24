import { exhibitChecks } from "../check-types";
import cases from "./mobius.json";

export const CHECKS = exhibitChecks(cases, {
  middle: {
    tex: String.raw`h = 2\,|U| = 2 \cdot 2`,
    symbols: [
      { tex: "h", key: "mobius_h" },
      { tex: "U", key: "mobius_U" },
    ],
  },
  third: {
    tex: String.raw`\ell = 2L = 2 \cdot 40\ \text{cm}`,
    symbols: [
      { tex: String.raw`\ell`, key: "mobius_l", unit: "cm" },
      { tex: "L", key: "mobius_L", unit: "cm" },
    ],
  },
  rings: {
    tex: "N = 2",
    symbols: [{ tex: "N", key: "mobius_N" }],
  },
  edge: {
    tex: String.raw`E = 2L = 2 \cdot 40\ \text{cm}`,
    symbols: [
      { tex: "E", key: "mobius_E", unit: "cm" },
      { tex: "L", key: "mobius_L", unit: "cm" },
    ],
  },
  surface: {
    tex: String.raw`r = \frac{L}{2\pi} + \frac{B}{2}\cos 60^\circ`,
    symbols: [
      { tex: "r", key: "mobius_r", unit: "cm" },
      { tex: "L", key: "mobius_L", unit: "cm" },
      { tex: "B", key: "mobius_B", unit: "cm" },
    ],
  },
  shortest: {
    tex: String.raw`L_\text{min} = \sqrt3\,B = \sqrt3 \cdot 5\ \text{cm}`,
    symbols: [
      { tex: String.raw`L_\text{min}`, key: "mobius_Lmin", unit: "cm" },
      { tex: "B", key: "mobius_B", unit: "cm" },
    ],
  },
});
