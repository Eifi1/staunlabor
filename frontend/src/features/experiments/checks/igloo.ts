import { exhibitChecks } from "../check-types";
import cases from "./igloo.json";

export const CHECKS = exhibitChecks(cases, {
  snow: {
    tex: String.raw`k = 0.138 - 1.01\,\varrho + 3.233\,\varrho^2`,
    symbols: [
      { tex: "k", key: "igloo_k", unit: "W/(m·K)" },
      { tex: String.raw`\varrho`, key: "igloo_rho", unit: "g/cm³" },
    ],
  },
  ice: {
    tex: String.raw`k = 0.138 - 1.01\,\varrho + 3.233\,\varrho^2`,
    symbols: [
      { tex: "k", key: "igloo_k", unit: "W/(m·K)" },
      { tex: String.raw`\varrho`, key: "igloo_rho", unit: "g/cm³" },
    ],
  },
  resolute: {
    tex: String.raw`G = q\,A`,
    symbols: [
      { tex: "G", key: "igloo_G", unit: "W/K" },
      { tex: "q", key: "igloo_q", unit: "W/(m²·K)" },
      { tex: "A", key: "igloo_A", unit: "m²" },
    ],
  },
  alone: {
    tex: String.raw`\Delta T = Q\,(R_\mathrm{i} + R_\mathrm{s} + R_\mathrm{a})`,
    symbols: [
      { tex: String.raw`\Delta T`, key: "igloo_DT", unit: "K" },
      { tex: "Q", key: "igloo_Q", unit: "W" },
      { tex: String.raw`R_\mathrm{i}`, key: "igloo_Ri", unit: "K/W" },
      { tex: String.raw`R_\mathrm{s}`, key: "igloo_Rs", unit: "K/W" },
      { tex: String.raw`R_\mathrm{a}`, key: "igloo_Ra", unit: "K/W" },
    ],
  },
  most: {
    tex: String.raw`T_\mathrm{max} = \frac{0.13\,Q}{A}`,
    symbols: [
      { tex: String.raw`T_\mathrm{max}`, key: "igloo_T", unit: "°C" },
      { tex: "Q", key: "igloo_Q", unit: "W" },
      { tex: "A", key: "igloo_A", unit: "m²" },
    ],
  },
  holds: {
    tex: String.raw`R_\mathrm{s}(d) + R_\mathrm{a}(d) = \frac{-T_\mathrm{a}}{Q}`,
    symbols: [
      { tex: "d", key: "igloo_d", unit: "m" },
      { tex: String.raw`R_\mathrm{s}`, key: "igloo_Rs", unit: "K/W" },
      { tex: String.raw`R_\mathrm{a}`, key: "igloo_Ra", unit: "K/W" },
      { tex: String.raw`T_\mathrm{a}`, key: "igloo_Ta", unit: "°C" },
      { tex: "Q", key: "igloo_Q", unit: "W" },
    ],
  },
});
