import { exhibitChecks } from "../check-types";
import cases from "./hermann.json";

export const CHECKS = exhibitChecks(cases, {
  gaze: {
    tex: String.raw`F = \iint K\,L\,dA = L\iint K\,dA = 0`,
    symbols: [
      { tex: "F", key: "hermann_F" },
      { tex: "K", key: "hermann_K" },
      { tex: "L", key: "hermann_L" },
    ],
  },
  line: {
    tex: String.raw`F_L = \operatorname{erf}\frac{w}{2\sqrt2\,\sigma_c} - \operatorname{erf}\frac{w}{2\sqrt2\,\sigma_s}`,
    symbols: [
      { tex: "F_L", key: "hermann_FL" },
      { tex: "w", key: "hermann_w", unit: "°" },
      { tex: String.raw`\sigma_c, \sigma_s`, key: "hermann_sigma", unit: "°" },
    ],
  },
  crossing: {
    tex: String.raw`F_L - F_X = (b_c - b_s)(b_c + b_s - 1)`,
    symbols: [
      { tex: "F_L", key: "hermann_FL" },
      { tex: "F_X", key: "hermann_FX" },
      { tex: "b_c, b_s", key: "hermann_b" },
    ],
  },
  fovea: {
    tex: String.raw`w^{*} \approx D_c = 4.5'`,
    symbols: [
      { tex: "w^{*}", key: "hermann_wstar", unit: "′" },
      { tex: "D_c", key: "hermann_Dc", unit: "′" },
    ],
  },
  wavy: {
    tex: String.raw`\frac{(F_L - F_X)_{\sim}}{(F_L - F_X)_{|}} = 1`,
    symbols: [{ tex: String.raw`(F_L - F_X)_{\sim}, (F_L - F_X)_{|}`, key: "hermann_ratio" }],
  },
});
