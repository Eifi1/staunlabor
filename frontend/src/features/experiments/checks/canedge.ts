import { exhibitChecks } from "../check-types";
import cases from "./canedge.json";

const TILT = { tex: String.raw`\beta`, key: "canedge_beta", unit: "°" };
const FEET = { tex: "b", key: "canedge_b", unit: "mm" };
const EMPTY = { tex: "x_D", key: "canedge_xD", unit: "mm" };
const NOSE = { tex: String.raw`\varrho`, key: "canedge_rho", unit: "mm" };
const CORNERS = [
  { tex: "a", key: "canedge_a", unit: "mm" },
  { tex: "u", key: "canedge_u", unit: "mm" },
  { tex: "R", key: "canedge_R", unit: "mm" },
  NOSE,
];
const BALANCE = {
  tex: String.raw`\frac{m\,x_D + M\,x_W}{m + M} = b`,
  symbols: [
    { tex: "m", key: "canedge_m", unit: "g" },
    { tex: "M", key: "canedge_M", unit: "g" },
    EMPTY,
    { tex: "x_W", key: "canedge_xW", unit: "mm" },
    FEET,
  ],
};

export const CHECKS = exhibitChecks(cases, {
  contact: {
    tex: String.raw`b = \sqrt{a^2 + u^2 - (R - \varrho)^2}`,
    symbols: [FEET, ...CORNERS],
  },
  lowest: BALANCE,
  highest: BALANCE,
  tilt: {
    tex: String.raw`\begin{aligned} \beta = {} & \arctan\frac{u}{a} \\ & {} - \arcsin\frac{R - \varrho}{\sqrt{a^2 + u^2}} \end{aligned}`,
    symbols: [TILT, ...CORNERS],
  },
  empty: {
    tex: String.raw`\begin{aligned} x_D = {} & \tfrac{1}{2} H \sin\beta \\ & {} - r_S\cos\beta - \varrho\sin\beta \end{aligned}`,
    symbols: [
      EMPTY,
      { tex: "H", key: "canedge_H", unit: "mm" },
      TILT,
      { tex: "r_S", key: "canedge_rS", unit: "mm" },
      NOSE,
    ],
  },
  brim: {
    tex: String.raw`\begin{aligned} V = {} & 355\ \text{ml} \\ & {} + \tfrac{\pi}{3} h\,(r_1^2 + r_1 r_2 + r_2^2) \end{aligned}`,
    symbols: [
      { tex: "V", key: "canedge_V", unit: "ml" },
      { tex: "h", key: "canedge_h", unit: "mm" },
      { tex: "r_1,\\ r_2", key: "canedge_r12", unit: "mm" },
    ],
  },
});
