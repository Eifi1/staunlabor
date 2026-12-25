import { exhibitChecks } from "../check-types";
import cases from "./slingshot.json";

export const CHECKS = exhibitChecks(cases, {
  closest: {
    tex: String.raw`r_{\min} = a\,(e - 1)`,
    symbols: [
      { tex: String.raw`r_{\min}`, key: "slingshot_rmin", unit: "km" },
      { tex: "a", key: "slingshot_a", unit: "km" },
      { tex: "e", key: "slingshot_e" },
    ],
  },
  turn: {
    tex: String.raw`\delta = 2\arctan\frac{GM}{B\,v^2}`,
    symbols: [
      { tex: String.raw`\delta`, key: "slingshot_delta", unit: "°" },
      { tex: "GM", key: "slingshot_GM", unit: "km³/s²" },
      { tex: "B", key: "slingshot_B", unit: "km" },
      { tex: "v", key: "slingshot_v", unit: "km/s" },
    ],
  },
  before: {
    tex: String.raw`w = \sqrt{u^2 + v^2 + 2\,u\,v\cos\alpha}`,
    symbols: [
      { tex: "w", key: "slingshot_w", unit: "km/s" },
      { tex: "u", key: "slingshot_u", unit: "km/s" },
      { tex: "v", key: "slingshot_v", unit: "km/s" },
      { tex: String.raw`\alpha`, key: "slingshot_alpha", unit: "°" },
    ],
  },
  after: {
    tex: String.raw`w' = \sqrt{u^2 + v^2 + 2\,u\,v\cos(\alpha - \delta)}`,
    symbols: [
      { tex: "w'", key: "slingshot_wp", unit: "km/s" },
      { tex: "u", key: "slingshot_u", unit: "km/s" },
      { tex: "v", key: "slingshot_v", unit: "km/s" },
      { tex: String.raw`\alpha`, key: "slingshot_alpha", unit: "°" },
      { tex: String.raw`\delta`, key: "slingshot_delta", unit: "°" },
    ],
  },
  in_front: {
    tex: String.raw`w' = u - v\,, \qquad \alpha + \delta = 180^\circ`,
    symbols: [
      { tex: "w'", key: "slingshot_wp", unit: "km/s" },
      { tex: "u", key: "slingshot_u", unit: "km/s" },
      { tex: "v", key: "slingshot_v", unit: "km/s" },
      { tex: String.raw`\alpha`, key: "slingshot_alpha", unit: "°" },
      { tex: String.raw`\delta`, key: "slingshot_delta", unit: "°" },
    ],
  },
  loss: {
    tex: String.raw`\Delta u = k\,\Delta w_x`,
    symbols: [
      { tex: String.raw`\Delta u`, key: "slingshot_du", unit: "m/s" },
      { tex: "k", key: "slingshot_k" },
      { tex: String.raw`\Delta w_x`, key: "slingshot_dwx", unit: "km/s" },
    ],
  },
});
