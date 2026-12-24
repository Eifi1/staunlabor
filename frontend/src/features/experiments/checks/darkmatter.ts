import { exhibitChecks } from "../check-types";
import cases from "./darkmatter.json";

export const CHECKS = exhibitChecks(cases, {
  weight: {
    tex: String.raw`M = \frac{v^2\,r}{G}`,
    symbols: [
      { tex: "M", key: "darkmatter_M", unit: "M☉" },
      { tex: "v", key: "darkmatter_v", unit: "km/s" },
      { tex: "r", key: "darkmatter_r", unit: "kpc" },
      { tex: "G", key: "darkmatter_G", unit: "kpc·(km/s)²/M☉" },
    ],
  },
  seen: {
    tex: String.raw`V_{\text{bar}} = \sqrt{V_{\text{gas}}^2 + \Upsilon\,V_{\text{disk}}^2}`,
    symbols: [
      { tex: String.raw`V_{\text{bar}}`, key: "darkmatter_Vbar", unit: "km/s" },
      { tex: String.raw`V_{\text{gas}}`, key: "darkmatter_Vgas", unit: "km/s" },
      { tex: String.raw`\Upsilon`, key: "darkmatter_Y", unit: "M☉/L☉" },
      { tex: String.raw`V_{\text{disk}}`, key: "darkmatter_Vdisk", unit: "km/s" },
    ],
  },
  core: {
    tex: String.raw`M = \frac{V_\infty^2\,r_c}{G}\left(1 - \frac{\pi}{4}\right)`,
    symbols: [
      { tex: "M", key: "darkmatter_M", unit: "M☉" },
      { tex: String.raw`V_\infty`, key: "darkmatter_Vinf", unit: "km/s" },
      { tex: "r_c", key: "darkmatter_rc", unit: "kpc" },
      { tex: "G", key: "darkmatter_G", unit: "kpc·(km/s)²/M☉" },
    ],
  },
  heavy: {
    tex: String.raw`\Upsilon = \frac{v^2 - V_{\text{gas}}^2}{V_{\text{disk}}^2}`,
    symbols: [
      { tex: String.raw`\Upsilon`, key: "darkmatter_Y", unit: "M☉/L☉" },
      { tex: "v", key: "darkmatter_v", unit: "km/s" },
      { tex: String.raw`V_{\text{gas}}`, key: "darkmatter_Vgas", unit: "km/s" },
      { tex: String.raw`V_{\text{disk}}`, key: "darkmatter_Vdisk", unit: "km/s" },
    ],
  },
  law: {
    tex: String.raw`v = \frac{V_{\text{bar}}}{\sqrt{1 - e^{-\sqrt{V_{\text{bar}}^2/(r\,g_\dagger)}}}}`,
    symbols: [
      { tex: "v", key: "darkmatter_v", unit: "m/s" },
      { tex: String.raw`V_{\text{bar}}`, key: "darkmatter_Vbar", unit: "m/s" },
      { tex: "r", key: "darkmatter_r", unit: "m" },
      { tex: String.raw`g_\dagger`, key: "darkmatter_gd", unit: "m/s²" },
    ],
  },
  missing: {
    tex: String.raw`M = \frac{(v^2 - V_{\text{bar}}^2)\,r}{G}`,
    symbols: [
      { tex: "M", key: "darkmatter_M", unit: "M☉" },
      { tex: "v", key: "darkmatter_v", unit: "km/s" },
      { tex: String.raw`V_{\text{bar}}`, key: "darkmatter_Vbar", unit: "km/s" },
      { tex: "r", key: "darkmatter_r", unit: "kpc" },
      { tex: "G", key: "darkmatter_G", unit: "kpc·(km/s)²/M☉" },
    ],
  },
});
