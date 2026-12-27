import { exhibitChecks } from "../check-types";
import cases from "./thermocouple.json";

const VOLTS = { tex: "V", key: "thermocouple_V", unit: "mV" };
const TABLE = { tex: "E", key: "thermocouple_E", unit: "mV" };
const HOT = { tex: "T_h", key: "thermocouple_Th", unit: "°C" };
const COLD = { tex: "T_k", key: "thermocouple_Tk", unit: "°C" };
const SLOPE = { tex: "S", key: "thermocouple_S", unit: "µV/K" };

export const CHECKS = exhibitChecks(cases, {
  table_k: {
    tex: String.raw`V = E(1000\ ^\circ\text{C})`,
    symbols: [VOLTS, TABLE],
  },
  table_s: {
    tex: String.raw`V = E(1000\ ^\circ\text{C})`,
    symbols: [VOLTS, TABLE],
  },
  cold_end: {
    tex: String.raw`\begin{gathered} V = E(T_h) - E(T_k) \\ T_h = 1000\ ^\circ\text{C}, \quad T_k = 20\ ^\circ\text{C} \end{gathered}`,
    symbols: [VOLTS, TABLE, HOT, COLD],
  },
  forgotten: {
    tex: String.raw`\begin{gathered} T_0 = d_0 + d_1V + \dots + d_9V^9 \\ V = 9.587 - 0.299\ \text{mV} \end{gathered}`,
    symbols: [
      { tex: "T_0", key: "thermocouple_T0", unit: "°C" },
      { tex: "d_n", key: "thermocouple_dn", unit: "°C/mVⁿ" },
      VOLTS,
    ],
  },
  sensitivity: {
    tex: String.raw`V \approx S\,(T_h - T_k)`,
    symbols: [VOLTS, SLOPE, HOT, COLD],
  },
  slope: {
    tex: String.raw`S \approx \frac{E(1010\ ^\circ\text{C}) - E(990\ ^\circ\text{C})}{20\ \text{K}}`,
    symbols: [SLOPE, TABLE],
  },
});
