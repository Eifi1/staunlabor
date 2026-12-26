import { exhibitChecks } from "../check-types";
import cases from "./hydrogenstore.json";

const ETA = { tex: String.raw`\eta`, key: "hydrogenstore_eta" };
const ELECTRONICS = { tex: String.raw`\eta_\mathrm{u}`, key: "hydrogenstore_etau" };
const CELL = { tex: String.raw`\eta_\mathrm{z}`, key: "hydrogenstore_etaz" };
const ELECTROLYSER = { tex: String.raw`\eta_\mathrm{e}`, key: "hydrogenstore_etae" };
const HEAT = { tex: "H", key: "hydrogenstore_H", unit: "kWh/kg" };
const RATE = { tex: "r", key: "hydrogenstore_r" };
const HOURS = { tex: "h", key: "hydrogenstore_h", unit: "h" };

export const CHECKS = exhibitChecks(cases, {
  trip: {
    tex: String.raw`\eta = \frac{\eta_\mathrm{u}^2\;H\,\eta_\mathrm{z}}{H/\eta_\mathrm{e} + w}`,
    symbols: [ETA, ELECTRONICS, HEAT, CELL, ELECTROLYSER, { tex: "w", key: "hydrogenstore_w", unit: "kWh/kg" }],
  },
  fuel: {
    tex: String.raw`m = \frac{1}{H\,\eta_\mathrm{z}\,\eta_\mathrm{u}}`,
    symbols: [{ tex: "m", key: "hydrogenstore_m", unit: "kg/kWh" }, HEAT, CELL, ELECTRONICS],
  },
  royal: {
    tex: String.raw`\eta = \eta_\mathrm{e}\,\eta_\mathrm{z}`,
    symbols: [ETA, ELECTROLYSER, CELL],
  },
  lake: {
    tex: String.raw`\frac{B}{h} = \frac{a}{h} + b`,
    symbols: [
      { tex: "B", key: "hydrogenstore_B", unit: "$/kW" },
      HOURS,
      { tex: "a", key: "hydrogenstore_a", unit: "$/kW" },
      { tex: "b", key: "hydrogenstore_b", unit: "$/kWh" },
    ],
  },
  annuity: {
    tex: String.raw`r = \frac{i}{1 - (1 + i)^{-N}}`,
    symbols: [RATE, { tex: "i", key: "hydrogenstore_i" }, { tex: "N", key: "hydrogenstore_N" }],
  },
  pays: {
    tex: String.raw`h = \frac{a_\mathrm{H} - a_\mathrm{S}}{b_\mathrm{S} - b_\mathrm{H} - \frac{n\,p}{r}\left(\frac{1}{\eta_\mathrm{H}} - \frac{1}{\eta_\mathrm{S}}\right)}`,
    symbols: [
      HOURS,
      { tex: String.raw`a_\mathrm{H},\ a_\mathrm{S}`, key: "hydrogenstore_aHS", unit: "$/kW" },
      { tex: String.raw`b_\mathrm{H},\ b_\mathrm{S}`, key: "hydrogenstore_bHS", unit: "$/kWh" },
      { tex: "n", key: "hydrogenstore_n" },
      { tex: "p", key: "hydrogenstore_p", unit: "$/kWh" },
      RATE,
      { tex: String.raw`\eta_\mathrm{H},\ \eta_\mathrm{S}`, key: "hydrogenstore_etaHS" },
    ],
  },
});
