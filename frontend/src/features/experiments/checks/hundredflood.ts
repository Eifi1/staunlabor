import { exhibitChecks } from "../check-types";
import cases from "./hundredflood.json";

const CHANCE = { tex: "P", key: "hundredflood_P" };
const FLOW = { tex: "q", key: "hundredflood_q" };
const LAST = { tex: "T_{100}", key: "hundredflood_T" };
const HEIGHT = { tex: "h", key: "hundredflood_h" };
const MEAN = { tex: "m", key: "hundredflood_m" };
const SPREAD = { tex: "s", key: "hundredflood_s" };

const rhine = (rare: string) =>
  String.raw`\begin{aligned} L &= -\ln ${rare} \\ q &= 2583.24 \\ &\quad - \frac{586.87}{0.0525} \left( L^{0.0525} - 1 \right) \end{aligned}`;

export const CHECKS = exhibitChecks(cases, {
  thirty: { tex: String.raw`P = 1 - 0.99^{30}`, symbols: [CHANCE] },
  twice: {
    tex: String.raw`\begin{aligned} P = 1 &- 0.99^{100} \\ &- 100 \cdot 0.01 \cdot 0.99^{99} \end{aligned}`,
    symbols: [CHANCE],
  },
  basel_100: { tex: rhine("0.99"), symbols: [FLOW, { tex: "L", key: "hundredflood_L" }] },
  basel_300: {
    tex: rhine(String.raw`\tfrac{299}{300}`),
    symbols: [FLOW, { tex: "L", key: "hundredflood_L" }],
  },
  drift: {
    tex: String.raw`\begin{aligned} h_{100} &= h - 99 \cdot 3.57 \\ z &= 1 - 0.0525 \\ &\quad \cdot \frac{h_{100} - 2583.24}{586.87} \\ T_{100} &= \frac{1}{1 - e^{-z^{1/0.0525}}} \end{aligned}`,
    symbols: [LAST, HEIGHT, { tex: "h_{100}", key: "hundredflood_h100" }, { tex: "z", key: "hundredflood_z" }],
  },
  reading: {
    tex: String.raw`\begin{aligned} k &= -\frac{\sqrt 6}{\pi} \left( 0.5772 + \ln \ln \tfrac{100}{99} \right) \\ \hat q &= m + k\, s \end{aligned}`,
    symbols: [
      { tex: String.raw`\hat q`, key: "hundredflood_estimate" },
      { tex: "k", key: "hundredflood_k" },
      MEAN,
      SPREAD,
    ],
  },
});
