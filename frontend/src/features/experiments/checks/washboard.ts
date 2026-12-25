import { exhibitChecks } from "../check-types";
import cases from "./washboard.json";

export const CHECKS = exhibitChecks(cases, {
  light: {
    tex: String.raw`v_\mathrm{c}(0.15\ \text{kg}) = 0.70\ \text{m/s}`,
    symbols: [{ tex: String.raw`v_\mathrm{c}`, key: "washboard_vc", unit: "m/s" }],
  },
  heavy: {
    tex: String.raw`v_\mathrm{c}(0.9\ \text{kg}) = 1.37\ \text{m/s}`,
    symbols: [{ tex: String.raw`v_\mathrm{c}`, key: "washboard_vc", unit: "m/s" }],
  },
  rate: {
    tex: String.raw`\sigma = \tfrac12 \ln\frac{(\alpha - \gamma k^2)^2 + (\beta k)^2}{(\alpha\chi - \gamma k^2)^2 + (\beta k - k^3)^2} + \ln\chi`,
    symbols: [
      { tex: String.raw`\sigma`, key: "washboard_sigma" },
      { tex: "k", key: "washboard_k", unit: "1/m" },
      { tex: String.raw`\alpha,\ \beta,\ \gamma`, key: "washboard_abc" },
      { tex: String.raw`\chi`, key: "washboard_chi" },
    ],
  },
  stepped: {
    tex: String.raw`m\ddot y = -mg + \mu g M + b\,(h_- - y) + c\,(\dot h_- - \dot y)`,
    symbols: [
      { tex: "m", key: "washboard_m", unit: "kg" },
      { tex: "y", key: "washboard_y", unit: "m" },
      { tex: "g", key: "washboard_g", unit: "m/s²" },
      { tex: String.raw`\mu`, key: "washboard_mu" },
      { tex: "M", key: "washboard_heap", unit: "kg" },
      { tex: "b", key: "washboard_b", unit: "N/m" },
      { tex: "c", key: "washboard_c", unit: "kg/s" },
      { tex: "h_-", key: "washboard_h", unit: "m" },
    ],
  },
  takeoff: {
    tex: String.raw`H = \frac{2\chi g}{(k v)^2}`,
    symbols: [
      { tex: "H", key: "washboard_high", unit: "m" },
      { tex: String.raw`\chi`, key: "washboard_chi" },
      { tex: "g", key: "washboard_g", unit: "m/s²" },
      { tex: "k", key: "washboard_k", unit: "1/m" },
      { tex: "v", key: "washboard_v", unit: "m/s" },
    ],
  },
});
