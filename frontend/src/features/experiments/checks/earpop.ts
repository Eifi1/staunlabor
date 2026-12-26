import { exhibitChecks } from "../check-types";
import cases from "./earpop.json";

const VALLEY = { tex: "h_0", key: "earpop_h0", unit: "m" };
const SEA = { tex: "p_0", key: "earpop_p0", unit: "hPa" };
const SEA_T = { tex: "T_0", key: "earpop_T0", unit: "K" };
const LAPSE = { tex: "L", key: "earpop_L", unit: "K/m" };
const POWER = { tex: "k", key: "earpop_k" };
const OPENS = { tex: String.raw`\Delta p_\mathrm{o}`, key: "earpop_opens", unit: "hPa" };
const SHUTS = { tex: String.raw`\Delta p_\mathrm{c}`, key: "earpop_shuts", unit: "hPa" };
const POPS = { tex: "n", key: "earpop_n" };

export const CHECKS = exhibitChecks(cases, {
  top: {
    tex: String.raw`p = p_0\left(1 - \frac{L\,h}{T_0}\right)^{k}`,
    symbols: [
      { tex: "p", key: "earpop_p", unit: "hPa" },
      { tex: "h", key: "earpop_h", unit: "m" },
      SEA,
      SEA_T,
      LAPSE,
      POWER,
    ],
  },
  chamber: {
    tex: String.raw`n = \left\lfloor \frac{D - \Delta p_\mathrm{o}}{\Delta p_\mathrm{o} - \Delta p_\mathrm{c}} \right\rfloor + 1`,
    symbols: [POPS, { tex: "D", key: "earpop_D", unit: "hPa" }, OPENS, SHUTS],
  },
  first: {
    tex: String.raw`p(h_0) - p(h_0 + z) = \Delta p_\mathrm{o}`,
    symbols: [{ tex: "p(h)", key: "earpop_ph", unit: "hPa" }, VALLEY, { tex: "z", key: "earpop_z", unit: "m" }, OPENS],
  },
  push: {
    tex: String.raw`F = \Delta p_\mathrm{o}\,A`,
    symbols: [{ tex: "F", key: "earpop_F", unit: "N" }, OPENS, { tex: "A", key: "earpop_A", unit: "m²" }],
  },
  descent: {
    tex: String.raw`d = n\,(\Delta p_\mathrm{o} - \Delta p_\mathrm{c})`,
    symbols: [{ tex: "d", key: "earpop_d", unit: "hPa" }, POPS, OPENS, SHUTS],
  },
  minute: {
    tex: String.raw`d = p(h_0) - p(h_0 + v)`,
    symbols: [
      { tex: "d", key: "earpop_d", unit: "hPa" },
      { tex: "p(h)", key: "earpop_ph", unit: "hPa" },
      VALLEY,
      { tex: "v", key: "earpop_v", unit: "m" },
    ],
  },
});
