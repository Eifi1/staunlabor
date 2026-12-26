import { exhibitChecks } from "../check-types";
import cases from "./sunoven.json";

const T = { tex: "T", key: "sunoven_T", unit: "°C" };
const AIR = { tex: "T_a", key: "sunoven_Ta", unit: "°C" };
const START = { tex: "T_0", key: "sunoven_T0", unit: "°C" };
const TIME = { tex: "t", key: "sunoven_t", unit: "s" };
const LOSS = { tex: "k", key: "sunoven_k", unit: "W/K" };
const HEAT = { tex: "C", key: "sunoven_C", unit: "J/K" };
const POWER = { tex: "P", key: "sunoven_P", unit: "W" };

export const CHECKS = exhibitChecks(cases, {
  cooling: { tex: String.raw`T = T_a + (T_0 - T_a)\,e^{-k t/C}`, symbols: [T, AIR, START, LOSS, TIME, HEAT] },
  ninety: {
    tex: String.raw`T = T_a + \frac{P}{k}\left(1 - e^{-k t/C}\right)`,
    symbols: [T, AIR, POWER, LOSS, TIME, HEAT],
  },
  line: {
    tex: String.raw`P_\text{net} = P - k\,(T - T_a)`,
    symbols: [{ tex: String.raw`P_\text{net}`, key: "sunoven_Pnet", unit: "W" }, POWER, LOSS, T, AIR],
  },
  energy: {
    tex: String.raw`Q = m\,c\,(T - T_a)`,
    symbols: [
      { tex: "Q", key: "sunoven_Q", unit: "J" },
      { tex: "m", key: "sunoven_m", unit: "kg" },
      { tex: "c", key: "sunoven_c", unit: "J/(kg·K)" },
      T,
      AIR,
    ],
  },
  rest: { tex: String.raw`T = T_a + \frac{P}{k}`, symbols: [T, AIR, POWER, LOSS] },
  boil: { tex: String.raw`C\,\frac{dT}{dt} = P - k\,(T - T_a)`, symbols: [HEAT, T, TIME, POWER, LOSS, AIR] },
});
