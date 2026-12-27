import { exhibitChecks } from "../check-types";
import cases from "./bikecomputer.json";

const SHOWN = { tex: "V", key: "bikecomputer_V", unit: "km/h" };
const ENTERED = { tex: "C'", key: "bikecomputer_Cset", unit: "m" };
const WAIT = { tex: "t_w", key: "bikecomputer_tw", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  ticks: {
    tex: String.raw`V = \frac{1 \cdot 210.5}{388} \cdot \frac{3.6 \cdot 1024}{100}`,
    symbols: [SHOWN],
  },
  tables: {
    tex: String.raw`e = \frac{C'}{C} - 1`,
    symbols: [{ tex: "e", key: "bikecomputer_e" }, ENTERED, { tex: "C", key: "bikecomputer_C", unit: "m" }],
  },
  course: {
    tex: String.raw`C'_1 = \frac{d}{d'}\,C'`,
    symbols: [
      { tex: "C'_1", key: "bikecomputer_C1", unit: "m" },
      ENTERED,
      { tex: "d", key: "bikecomputer_d", unit: "km" },
      { tex: "d'", key: "bikecomputer_dshown", unit: "km" },
    ],
  },
  slowest: {
    tex: String.raw`t_w = \frac{C'}{V_{\min}}`,
    symbols: [WAIT, ENTERED, { tex: String.raw`V_{\min}`, key: "bikecomputer_Vmin", unit: "km/h" }],
  },
  whole: {
    tex: String.raw`\Delta V = \frac{C'}{G}`,
    symbols: [
      { tex: String.raw`\Delta V`, key: "bikecomputer_dV", unit: "km/h" },
      ENTERED,
      { tex: "G", key: "bikecomputer_G", unit: "s" },
    ],
  },
  standstill: {
    tex: String.raw`\Delta t = t_w - \sqrt{\frac{2x}{a}}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "bikecomputer_dt", unit: "s" },
      WAIT,
      { tex: "x", key: "bikecomputer_x", unit: "m" },
      { tex: "a", key: "bikecomputer_a", unit: "m/s²" },
    ],
  },
});
