import { exhibitChecks } from "../check-types";
import cases from "./kirkwood.json";

export const CHECKS = exhibitChecks(cases, {
  year: {
    tex: String.raw`T_J = \sqrt{\frac{a_J^3}{1 + m}}`,
    symbols: [
      { tex: "T_J", key: "kirkwood_TJ", unit: "a" },
      { tex: "a_J", key: "kirkwood_aJ", unit: "au" },
      { tex: "m", key: "kirkwood_m", unit: "M☉" },
    ],
  },
  three_one: {
    tex: String.raw`a = a_J\left(\frac{1}{3}\right)^{2/3}`,
    symbols: [
      { tex: "a", key: "kirkwood_a", unit: "au" },
      { tex: "a_J", key: "kirkwood_aJ", unit: "au" },
    ],
  },
  two_one: {
    tex: String.raw`a = a_J\left(\frac{1}{2}\right)^{2/3}`,
    symbols: [
      { tex: "a", key: "kirkwood_a", unit: "au" },
      { tex: "a_J", key: "kirkwood_aJ", unit: "au" },
    ],
  },
  meetings: {
    tex: String.raw`\Delta\varphi = \frac{360^\circ}{3 - 1}`,
    symbols: [{ tex: String.raw`\Delta\varphi`, key: "kirkwood_dphi", unit: "°" }],
  },
  alone: {
    tex: "e = 0.15",
    symbols: [{ tex: "e", key: "kirkwood_e" }],
  },
  mars: {
    tex: String.raw`e = 1 - \frac{1.6660\ \text{au}}{2.50\ \text{au}}`,
    symbols: [{ tex: "e", key: "kirkwood_e" }],
  },
});
