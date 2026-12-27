import { exhibitChecks } from "../check-types";
import cases from "./buswait.json";

const WAIT = { tex: "W", key: "buswait_wait", unit: "min" };
const WAIT_S = { tex: "W", key: "buswait_wait", unit: "s" };
const EXTRA = { tex: "s", key: "buswait_spread" };

export const CHECKS = exhibitChecks(cases, {
  timetable: {
    tex: String.raw`\begin{aligned} W &= \frac{6 \cdot 4^2 + 3 \cdot 12^2}{2\,(6 \cdot 4 + 3 \cdot 12)}\ \text{min} \\ &= 4.4\ \text{min} \end{aligned}`,
    symbols: [WAIT],
  },
  random: {
    tex: String.raw`W = m = 10\ \text{min}`,
    symbols: [WAIT, { tex: "m", key: "buswait_mean", unit: "min" }],
  },
  south: {
    tex: String.raw`\begin{aligned} W &= \tfrac{130.1\ \text{s}}{2}\,(1 + s^2) \\ s &= 1.14 \end{aligned}`,
    symbols: [WAIT_S, EXTRA],
  },
  north: {
    tex: String.raw`\begin{aligned} W &= \tfrac{146.9\ \text{s}}{2}\,(1 + s^2) \\ s &= 0.69 \end{aligned}`,
    symbols: [WAIT_S, EXTRA],
  },
  people: {
    tex: String.raw`P = \int_1^\infty \left(\tfrac12 + \tfrac{\varepsilon}{2}\right) e^{-\varepsilon}\, d\varepsilon`,
    symbols: [
      { tex: "P", key: "buswait_people" },
      { tex: String.raw`\varepsilon`, key: "buswait_random" },
    ],
  },
  stop: {
    tex: String.raw`W = \frac{m}{2} + \frac{\sigma^2}{2\,m}`,
    symbols: [
      WAIT,
      { tex: "m", key: "buswait_mean", unit: "min" },
      { tex: String.raw`\sigma`, key: "buswait_sigma", unit: "min" },
    ],
  },
});
