import { exhibitChecks } from "../check-types";
import cases from "./warmrock.json";

const G = { tex: "G", key: "warmrock_G", unit: "K/km" };
const T = { tex: "T", key: "warmrock_T", unit: "°C" };
const T0 = { tex: "T_0", key: "warmrock_T0", unit: "°C" };
const BETA = { tex: String.raw`\beta`, key: "warmrock_beta", unit: "K/km" };
const D = { tex: "d", key: "warmrock_d", unit: "km" };
const LAMBDA = { tex: String.raw`\lambda`, key: "warmrock_lambda", unit: "km" };
const FLOW = [G, { tex: "q", key: "warmrock_q", unit: "mW/m²" }, { tex: "K", key: "warmrock_K", unit: "W/(m·K)" }];

export const CHECKS = exhibitChecks(cases, {
  flow: { tex: String.raw`G = \frac{q}{K}`, symbols: FLOW },
  rule: {
    tex: String.raw`\Delta T = \frac{100\ \text{m}}{33\ \text{m/K}} \approx 3\ \text{K}`,
    symbols: [{ tex: String.raw`\Delta T`, key: "warmrock_dT", unit: "K" }],
  },
  summit: {
    tex: String.raw`T = 15 - \beta\,h`,
    symbols: [T, BETA, { tex: "h", key: "warmrock_h", unit: "km" }],
  },
  hills: {
    tex: String.raw`\begin{aligned} T ={}& T_0 + G\,d \\ &+ (G - \beta)\,h_0\,e^{-2\pi d/\lambda} \end{aligned}`,
    symbols: [T, T0, G, D, BETA, { tex: "h_0", key: "warmrock_h0", unit: "km" }, LAMBDA],
  },
  gotthard: {
    tex: String.raw`\begin{aligned} T ={}& T_0 + G\,d \\ &+ (G - \beta)\,C\,e^{-2\pi d/\lambda} \end{aligned}`,
    symbols: [T, T0, G, D, BETA, { tex: "C", key: "warmrock_C", unit: "km" }, LAMBDA],
  },
  valley: {
    tex: String.raw`\begin{aligned} T ={}& T_0 + G\,d \\ &- (G - \beta)\,C\,e^{-2\pi d/\lambda} \\ C ={}& w\,e^{2\pi w/\lambda} \\ w ={}& \frac{H}{e^{2\pi H/\lambda} + 1} \end{aligned}`,
    symbols: [
      T,
      T0,
      G,
      D,
      BETA,
      { tex: "C", key: "warmrock_C", unit: "km" },
      { tex: "w", key: "warmrock_w", unit: "km" },
      { tex: "H", key: "warmrock_H", unit: "km" },
      LAMBDA,
    ],
  },
});
