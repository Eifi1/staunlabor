import { exhibitChecks } from "../check-types";
import cases from "./shotput.json";

const THETA = { tex: String.raw`\theta`, key: "shotput_theta", unit: "°" };
const D = { tex: "d", key: "shotput_d", unit: "m" };
const V = { tex: "v", key: "shotput_v", unit: "m/s" };
const H = { tex: "h", key: "shotput_h", unit: "m" };
const G = { tex: "g", key: "shotput_g", unit: "m/s²" };
const BODY = {
  tex: String.raw`\max_{\theta}\; d\bigl(\theta,\, v(\theta),\, h(\theta)\bigr)`,
  symbols: [D, THETA, V, H],
};

export const CHECKS = exhibitChecks(cases, {
  best1: BODY,
  best2: BODY,
  best5: BODY,
  held: {
    tex: String.raw`\max_{\theta}\; d(\theta, v, h), \quad v, h = \text{const.}`,
    symbols: [D, THETA, V, H],
  },
  speed: {
    tex: String.raw`v = \sqrt{v_\mathrm{i}^2 + 2\,F_\mathrm{n}\,l/m}`,
    symbols: [
      V,
      { tex: String.raw`v_\mathrm{i}`, key: "shotput_vi", unit: "m/s" },
      { tex: String.raw`F_\mathrm{n}`, key: "shotput_net", unit: "N" },
      { tex: "l", key: "shotput_l", unit: "m" },
      { tex: "m", key: "shotput_m", unit: "kg" },
    ],
  },
  farthest: {
    tex: String.raw`d_\mathrm{max} = \frac{v^2}{g}\,\sqrt{1 + \frac{2\,g\,h}{v^2}}`,
    symbols: [{ tex: String.raw`d_\mathrm{max}`, key: "shotput_dmax", unit: "m" }, V, G, H],
  },
});
