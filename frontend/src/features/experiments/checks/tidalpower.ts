import { exhibitChecks } from "../check-types";
import cases from "./tidalpower.json";

export const CHECKS = exhibitChecks(cases, {
  basin: {
    tex: String.raw`W = \tfrac{1}{2}\,\rho\,g\,A\,R^2`,
    symbols: [
      { tex: "W", key: "tidalpower_W", unit: "J" },
      { tex: String.raw`\rho`, key: "tidalpower_rho", unit: "kg/m³" },
      { tex: "g", key: "tidalpower_g", unit: "m/s²" },
      { tex: "A", key: "tidalpower_A", unit: "m²" },
      { tex: "R", key: "tidalpower_R", unit: "m" },
    ],
  },
  pool: {
    tex: String.raw`p = \frac{W}{A\,T}`,
    symbols: [
      { tex: "p", key: "tidalpower_p", unit: "W/m²" },
      { tex: "W", key: "tidalpower_W", unit: "J" },
      { tex: "A", key: "tidalpower_A", unit: "m²" },
      { tex: "T", key: "tidalpower_T", unit: "s" },
    ],
  },
  year: {
    tex: String.raw`E_\mathrm{a} = E\,\frac{T_\mathrm{a}}{T}`,
    symbols: [
      { tex: String.raw`E_\mathrm{a}`, key: "tidalpower_Ea", unit: "GWh" },
      { tex: "E", key: "tidalpower_E", unit: "GWh" },
      { tex: String.raw`T_\mathrm{a}`, key: "tidalpower_Ta", unit: "h" },
      { tex: "T", key: "tidalpower_T", unit: "h" },
    ],
  },
  ebb: {
    tex: String.raw`s = \frac{E}{W}`,
    symbols: [
      { tex: "s", key: "tidalpower_s" },
      { tex: "E", key: "tidalpower_E", unit: "J" },
      { tex: "W", key: "tidalpower_W", unit: "J" },
    ],
  },
  head: {
    tex: String.raw`H = \frac{R}{2}\left(1 - \cos\frac{2\pi t}{T}\right)`,
    symbols: [
      { tex: "H", key: "tidalpower_H", unit: "m" },
      { tex: "R", key: "tidalpower_R", unit: "m" },
      { tex: "t", key: "tidalpower_t", unit: "h" },
      { tex: "T", key: "tidalpower_T", unit: "h" },
    ],
  },
});
