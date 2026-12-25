import { exhibitChecks } from "../check-types";
import cases from "./cricket.json";

export const CHECKS = exhibitChecks(cases, {
  dolbear: {
    tex: String.raw`T_F = 50 + \frac{N - 40}{4}`,
    symbols: [
      { tex: "T_F", key: "cricket_F", unit: "°F" },
      { tex: "N", key: "cricket_N", unit: "1/min" },
    ],
  },
  second: {
    tex: String.raw`f = \frac{k\,T_F + b}{60}`,
    symbols: [
      { tex: "f", key: "cricket_f", unit: "1/s" },
      { tex: "k", key: "cricket_k", unit: "1/(min·°F)" },
      { tex: "T_F", key: "cricket_F", unit: "°F" },
      { tex: "b", key: "cricket_b", unit: "1/min" },
    ],
  },
  nebraska: {
    tex: String.raw`N = k\,T_F + b`,
    symbols: [
      { tex: "N", key: "cricket_N", unit: "1/min" },
      { tex: "k", key: "cricket_k", unit: "1/(min·°F)" },
      { tex: "T_F", key: "cricket_F", unit: "°F" },
      { tex: "b", key: "cricket_b", unit: "1/min" },
    ],
  },
  oregon: {
    tex: String.raw`N = k\,T_F + b`,
    symbols: [
      { tex: "N", key: "cricket_N", unit: "1/min" },
      { tex: "k", key: "cricket_k", unit: "1/(min·°F)" },
      { tex: "T_F", key: "cricket_F", unit: "°F" },
      { tex: "b", key: "cricket_b", unit: "1/min" },
    ],
  },
  riley: {
    tex: String.raw`N = k\,T_F + b`,
    symbols: [
      { tex: "N", key: "cricket_N", unit: "1/min" },
      { tex: "k", key: "cricket_k", unit: "1/(min·°F)" },
      { tex: "T_F", key: "cricket_F", unit: "°F" },
      { tex: "b", key: "cricket_b", unit: "1/min" },
    ],
  },
  doubling: {
    tex: String.raw`Q_{10} = \frac{N_{25}}{N_{15}}`,
    symbols: [
      { tex: "Q_{10}", key: "cricket_Q" },
      { tex: "N_{25}", key: "cricket_N25", unit: "1/min" },
      { tex: "N_{15}", key: "cricket_N15", unit: "1/min" },
    ],
  },
});
