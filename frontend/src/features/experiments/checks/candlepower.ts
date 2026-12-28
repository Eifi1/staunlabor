import { exhibitChecks } from "../check-types";
import cases from "./candlepower.json";

const REST = { tex: "P_0", key: "candlepower_P0", unit: "W" };
const DAY = { tex: String.raw`t_\text{d}`, key: "candlepower_td", unit: "s" };
const BODY = [
  { tex: "a", key: "candlepower_a", unit: "J/kg" },
  { tex: "m", key: "candlepower_m", unit: "kg" },
  { tex: "b", key: "candlepower_b", unit: "J" },
];
const RATIO = { tex: "f", key: "candlepower_f" };
const BASAL = {
  tex: String.raw`E_0 = a\,m + b`,
  symbols: [{ tex: "E_0", key: "candlepower_E0", unit: "J" }, ...BODY],
};

export const CHECKS = exhibitChecks(cases, {
  women: BASAL,
  men: BASAL,
  eighty: { tex: String.raw`P_0 = \frac{a\,m + b}{t_\text{d}}`, symbols: [REST, ...BODY, DAY] },
  seated: {
    tex: String.raw`P = f\,P_0`,
    symbols: [{ tex: "P", key: "candlepower_P", unit: "W" }, RATIO, REST],
  },
  day: {
    tex: String.raw`\bar P = P_0\,\frac{\sum_i f_i\,t_i}{t_\text{d}}`,
    symbols: [
      { tex: String.raw`\bar P`, key: "candlepower_mean", unit: "W" },
      REST,
      { tex: "f_i", key: "candlepower_fi" },
      { tex: "t_i", key: "candlepower_ti", unit: "s" },
      DAY,
    ],
  },
  hall: {
    tex: String.raw`P_\text{H} = N\,f\,P_0`,
    symbols: [
      { tex: String.raw`P_\text{H}`, key: "candlepower_PH", unit: "W" },
      { tex: "N", key: "candlepower_N" },
      RATIO,
      REST,
    ],
  },
});
