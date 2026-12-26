import { exhibitChecks } from "../check-types";
import cases from "./discusthrow.json";

const RANGE = [
  { tex: "R", key: "discusthrow_R", unit: "m" },
  { tex: String.raw`\beta`, key: "discusthrow_beta", unit: "°" },
  { tex: String.raw`\delta`, key: "discusthrow_delta", unit: "°" },
  { tex: "w", key: "discusthrow_w", unit: "m/s" },
];

export const CHECKS = exhibitChecks(cases, {
  tail: {
    tex: String.raw`\max_{\beta,\,\delta} R(\beta, \delta, w)`,
    symbols: RANGE,
  },
  still: {
    tex: String.raw`\max_{\beta,\,\delta} R(\beta, \delta, 0)`,
    symbols: RANGE.slice(0, 3),
  },
  worst: {
    tex: String.raw`\min_{w}\,\max_{\beta,\,\delta} R(\beta, \delta, w)`,
    symbols: RANGE,
  },
  tilt: {
    tex: String.raw`\frac{\partial R}{\partial \delta} = 0`,
    symbols: [RANGE[0], RANGE[2]],
  },
  stream: {
    tex: String.raw`\begin{aligned} u^2 ={}& (v\cos\beta + w)^2 \\ &+ (v\sin\beta)^2 \end{aligned}`,
    symbols: [
      { tex: "u", key: "discusthrow_u", unit: "m/s" },
      { tex: "v", key: "discusthrow_v", unit: "m/s" },
      RANGE[1],
      RANGE[3],
    ],
  },
  parabola: {
    tex: String.raw`\begin{gathered} R = \frac{v_x}{g}\left(v_y + \sqrt{v_y^2 + 2\,g\,h}\right) \\ v_x = v\cos\beta, \quad v_y = v\sin\beta \end{gathered}`,
    symbols: [
      { tex: "R", key: "discusthrow_R0", unit: "m" },
      { tex: "v_x, v_y", key: "discusthrow_vxy", unit: "m/s" },
      { tex: "v", key: "discusthrow_v", unit: "m/s" },
      RANGE[1],
      { tex: "g", key: "discusthrow_g", unit: "m/s²" },
      { tex: "h", key: "discusthrow_h", unit: "m" },
    ],
  },
});
