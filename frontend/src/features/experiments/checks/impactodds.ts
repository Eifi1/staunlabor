import { exhibitChecks } from "../check-types";
import cases from "./impactodds.json";

const WAIT = { tex: "T", key: "impactodds_T", unit: "a" };
const MEGATONS = { tex: String.raw`E_\text{Mt}`, key: "impactodds_EMt", unit: "Mt" };
const COUNTS = { tex: String.raw`T = 109\,E_\text{Mt}^{0.78}`, symbols: [WAIT, MEGATONS] };

export const CHECKS = exhibitChecks(cases, {
  flash: {
    tex: String.raw`T = \frac{1}{3.7\,E_\text{kt}^{-0.9}}`,
    symbols: [WAIT, { tex: String.raw`E_\text{kt}`, key: "impactodds_Ekt", unit: "kt" }],
  },
  tunguska: COUNTS,
  kilometre: COUNTS,
  five: COUNTS,
  lifetime: {
    tex: String.raw`P = 1 - e^{-t/T}`,
    symbols: [{ tex: "P", key: "impactodds_P" }, { tex: "t", key: "impactodds_t", unit: "a" }, WAIT],
  },
  place: {
    tex: String.raw`T_1 = T\,\frac{4\pi R^2}{A}`,
    symbols: [
      { tex: "T_1", key: "impactodds_T1", unit: "a" },
      WAIT,
      { tex: "R", key: "impactodds_R", unit: "km" },
      { tex: "A", key: "impactodds_A", unit: "km²" },
    ],
  },
});
