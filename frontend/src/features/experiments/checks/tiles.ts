import { exhibitChecks } from "../check-types";
import cases from "./tiles.json";

export const CHECKS = exhibitChecks(cases, {
  uniform: {
    tex: String.raw`F = \iint K\,L\,dA = L\iint K\,dA = 0`,
    symbols: [
      { tex: "F", key: "tiles_F" },
      { tex: "K", key: "tiles_K" },
      { tex: "L", key: "tiles_L" },
    ],
  },
  filter: {
    tex: String.raw`F = (g - L_d)\left(\operatorname{erf}\frac{w}{2\sqrt2\,\sigma_c} - \operatorname{erf}\frac{w}{2\sqrt2\,\sigma_s}\right)`,
    symbols: [
      { tex: "F", key: "tiles_F" },
      { tex: "g", key: "tiles_g" },
      { tex: "L_d", key: "tiles_Ld" },
      { tex: "w", key: "tiles_w" },
      { tex: String.raw`\sigma_c, \sigma_s`, key: "tiles_sigma" },
    ],
  },
  grey: {
    tex: String.raw`\frac{\max\bigl(|\theta(g{=}0)|,\ |\theta(g{=}1)|\bigr)}{\theta(g{=}\tfrac12)} \approx 0`,
    symbols: [
      { tex: String.raw`\theta`, key: "tiles_theta", unit: "°" },
      { tex: "g", key: "tiles_grey" },
    ],
  },
  stripes: {
    tex: String.raw`\theta(-s) = -\theta(s) \;\Rightarrow\; \theta(0) = \theta(1) = 0`,
    symbols: [
      { tex: String.raw`\theta`, key: "tiles_theta", unit: "°" },
      { tex: "s", key: "tiles_s" },
    ],
  },
  wide: {
    tex: String.raw`\arctan\frac{w^{*}\,h}{d} \approx 10'`,
    symbols: [
      { tex: "w^{*}", key: "tiles_wstar" },
      { tex: "h, d", key: "tiles_hd" },
    ],
  },
});
