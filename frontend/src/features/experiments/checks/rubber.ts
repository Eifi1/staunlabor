import { exhibitChecks } from "../check-types";
import cases from "./rubber.json";

export const CHECKS = exhibitChecks(cases, {
  joule: {
    tex: String.raw`\Delta T_{\mathrm{Joule}} = 0.180\,{}^\circ\mathrm{C} \ \approx\ \int_{\ell}^{1.9375\,\ell} \frac{T}{m\,c}\left(\frac{\partial F}{\partial T}\right)_{\!L}\mathrm{d}L, \quad T_0 = 7.8\,{}^\circ\mathrm{C}`,
    symbols: [
      { tex: String.raw`\Delta T_{\mathrm{Joule}}`, key: "rubber_dTJ", unit: "K" },
      { tex: String.raw`\ell, L`, key: "rubber_lL", unit: "m" },
      { tex: "T, T_0", key: "rubber_T", unit: "K" },
      { tex: "m", key: "rubber_m", unit: "kg" },
      { tex: "c", key: "rubber_c", unit: "J/(kg·K)" },
      { tex: "F", key: "rubber_F", unit: "N" },
    ],
  },
  release: {
    tex: String.raw`\Delta s = \int_0^{\varepsilon}\left(\frac{\partial \sigma}{\partial T}\right)_{\!\varepsilon}\mathrm{d}\varepsilon, \quad \Delta T = -\frac{T_0}{c}\,\Delta s, \quad \sigma = \frac{n\,k\,T}{V}\left(\lambda - \frac{1}{\lambda^2}\right)`,
    symbols: [
      { tex: String.raw`\Delta s`, key: "rubber_ds", unit: "J/(kg·K)" },
      { tex: String.raw`\sigma`, key: "rubber_sigma", unit: "Pa" },
      { tex: String.raw`\varepsilon, \lambda`, key: "rubber_eps" },
      { tex: "T, T_0", key: "rubber_T", unit: "K" },
      { tex: "c", key: "rubber_c", unit: "J/(kg·K)" },
      { tex: "n\\,k", key: "rubber_nk", unit: "J/K" },
      { tex: "V", key: "rubber_V", unit: "m³" },
    ],
  },
  work: {
    tex: String.raw`\Delta T = \frac{W}{m\,c} = \frac{1}{m\,c}\int_{\ell}^{\lambda\ell} F\,\mathrm{d}L`,
    symbols: [
      { tex: String.raw`\Delta T`, key: "rubber_dT", unit: "K" },
      { tex: "W", key: "rubber_W", unit: "J" },
      { tex: "m", key: "rubber_m", unit: "kg" },
      { tex: "c", key: "rubber_c", unit: "J/(kg·K)" },
      { tex: "F", key: "rubber_F", unit: "N" },
      { tex: String.raw`\ell, L`, key: "rubber_lL", unit: "m" },
    ],
  },
  newton: {
    tex: String.raw`\frac{T(t) - T_a}{T(0) - T_a} = e^{-t/\tau}, \quad \tau = \frac{m\,c}{h\,A}, \quad A = 2\,(w + d)\,\ell\,\sqrt{\lambda}`,
    symbols: [
      { tex: "T, T_a", key: "rubber_Ta", unit: "K" },
      { tex: "t", key: "rubber_t", unit: "s" },
      { tex: String.raw`\tau`, key: "rubber_tau", unit: "s" },
      { tex: "h", key: "rubber_h", unit: "W/(m²·K)" },
      { tex: "A", key: "rubber_A", unit: "m²" },
      { tex: "w, d", key: "rubber_wd", unit: "m" },
    ],
  },
  lifts: {
    tex: String.raw`\lambda^3 - C\lambda^2 - 1 = 0, \quad C = \frac{M\,g\,\ell(T)}{n\,k\,T}, \quad \Delta h = \lambda_{20}\,\ell(T_{20}) - \lambda_{60}\,\ell(T_{60})`,
    symbols: [
      { tex: String.raw`\lambda`, key: "rubber_lambda" },
      { tex: "M", key: "rubber_M", unit: "kg" },
      { tex: "g", key: "rubber_g", unit: "m/s²" },
      { tex: String.raw`\ell(T)`, key: "rubber_ell", unit: "m" },
      { tex: "n\\,k", key: "rubber_nk", unit: "J/K" },
      { tex: String.raw`\Delta h`, key: "rubber_dh", unit: "m" },
    ],
  },
  modulus: {
    tex: String.raw`G = 4.3\ \mathrm{kgf/cm^2} \ \approx\ G(T) = \frac{\rho\,s\,T/T_r}{1 + \beta\,(T - T_r)}`,
    symbols: [
      { tex: "G", key: "rubber_G", unit: "Pa" },
      { tex: String.raw`\rho`, key: "rubber_rho", unit: "kg/m³" },
      { tex: "s", key: "rubber_s", unit: "J/kg" },
      { tex: "T, T_r", key: "rubber_Tr", unit: "K" },
      { tex: String.raw`\beta`, key: "rubber_beta", unit: "1/K" },
    ],
  },
});
