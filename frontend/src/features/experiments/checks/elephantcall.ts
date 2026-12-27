import { exhibitChecks } from "../check-types";
import cases from "./elephantcall.json";

const CALL = { tex: "L_1", key: "elephantcall_L1", unit: "dB" };
const LEVEL = { tex: "L", key: "elephantcall_L", unit: "dB" };
const WAY = { tex: "D", key: "elephantcall_D", unit: "m" };
const METRE = { tex: "D_1", key: "elephantcall_D1", unit: "m" };
const HEIGHT = { tex: "H", key: "elephantcall_H", unit: "m" };
const LIMIT = { tex: String.raw`\theta_\text{m}`, key: "elephantcall_theta", unit: "°" };
const RADIUS = { tex: "R", key: "elephantcall_R", unit: "m" };
const SHARE = { tex: "W", key: "elephantcall_W" };

export const CHECKS = exhibitChecks(cases, {
  ear: { tex: String.raw`D = D_1 \cdot 10^{(L_1 - L)/20}`, symbols: [WAY, METRE, CALL, LEVEL] },
  fade: {
    tex: String.raw`b = \frac{b_\text{s}}{2.3}`,
    symbols: [
      { tex: "b", key: "elephantcall_b", unit: "dB/km" },
      { tex: String.raw`b_\text{s}`, key: "elephantcall_bs", unit: "dB/km" },
    ],
  },
  top: {
    tex: String.raw`H = \frac{R}{\cos \theta_\text{m}} - R`,
    symbols: [HEIGHT, RADIUS, LIMIT],
  },
  night: {
    tex: String.raw`\begin{aligned} L = L_1 &- 20 \lg \frac{D}{D_1} \\ &+ 10 \lg \frac{D \sin \theta_\text{m}}{H} \end{aligned}`,
    symbols: [LEVEL, CALL, WAY, METRE, LIMIT, HEIGHT],
  },
  noon: {
    tex: String.raw`L = L_1 - 20 \lg \frac{D}{D_1} + 20 \lg W`,
    symbols: [LEVEL, CALL, WAY, METRE, SHARE],
  },
});
