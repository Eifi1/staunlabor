import { exhibitChecks } from "../check-types";
import cases from "./mirrormolecule.json";

export const CHECKS = exhibitChecks(cases, {
  angle: {
    tex: String.raw`\cos\theta = -\tfrac13`,
    symbols: [{ tex: String.raw`\theta`, key: "mirrormolecule_theta", unit: "°" }],
  },
  grips: {
    tex: String.raw`N = 4 \cdot 3 = 12`,
    symbols: [{ tex: "N", key: "mirrormolecule_N" }],
  },
  glycine: {
    tex: String.raw`n = 4`,
    symbols: [{ tex: "n", key: "mirrormolecule_n" }],
  },
  two: {
    tex: String.raw`n = 4 - 2 = 2`,
    symbols: [{ tex: "n", key: "mirrormolecule_n" }],
  },
  apart: {
    tex: String.raw`\begin{aligned} s^2 &= 2 + \tfrac23 \\ d &= \sqrt{\tfrac{2 s^2}{4}} = \tfrac{2}{\sqrt3} \end{aligned}`,
    symbols: [
      { tex: "s", key: "mirrormolecule_s" },
      { tex: "d", key: "mirrormolecule_d" },
    ],
  },
  hand: {
    tex: String.raw`V = -\frac{4}{(\sqrt3)^3} = -0.770`,
    symbols: [{ tex: "V", key: "mirrormolecule_V" }],
  },
});
