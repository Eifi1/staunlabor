import { exhibitChecks } from "../check-types";
import cases from "./boltstretch.json";

const TORQUE = { tex: "T", key: "boltstretch_T", unit: "N·m" };
const FORCE = { tex: "F", key: "boltstretch_F", unit: "kN" };
const FACTOR = { tex: "K", key: "boltstretch_K" };
const SIZE = { tex: "d", key: "boltstretch_d", unit: "mm" };
const AREA = { tex: "A", key: "boltstretch_A", unit: "mm²" };
const TWIST = { tex: "k", key: "boltstretch_k" };

const CLAMP = { tex: String.raw`F = \frac{T}{K\,d}`, symbols: [FORCE, TORQUE, FACTOR, SIZE] };

export const CHECKS = exhibitChecks(cases, {
  table: CLAMP,
  twelve: CLAMP,
  ninety: {
    tex: String.raw`\eta = \frac{F\,\sqrt{1 + 3k^2}}{A\,R_e}`,
    symbols: [
      { tex: String.raw`\eta`, key: "boltstretch_eta" },
      FORCE,
      TWIST,
      AREA,
      { tex: "R_e", key: "boltstretch_Re", unit: "GPa" },
    ],
  },
  stretch: {
    tex: String.raw`\Delta l = \frac{F\,l}{E\,A}`,
    symbols: [
      { tex: String.raw`\Delta l`, key: "boltstretch_dl", unit: "mm" },
      FORCE,
      { tex: "l", key: "boltstretch_l", unit: "mm" },
      { tex: "E", key: "boltstretch_E", unit: "GPa" },
      AREA,
    ],
  },
  opens: {
    tex: String.raw`L^* = \frac{F}{1 - C}`,
    symbols: [{ tex: "L^*", key: "boltstretch_Lstar", unit: "kN" }, FORCE, { tex: "C", key: "boltstretch_C" }],
  },
  snaps: {
    tex: String.raw`T_m = \frac{K\,d\,A\,R_m}{\sqrt{1 + 3k^2}}`,
    symbols: [
      { tex: "T_m", key: "boltstretch_Tm", unit: "N·m" },
      FACTOR,
      SIZE,
      AREA,
      { tex: "R_m", key: "boltstretch_Rm", unit: "GPa" },
      TWIST,
    ],
  },
});
