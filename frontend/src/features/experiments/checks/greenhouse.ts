import { exhibitChecks } from "../check-types";
import cases from "./greenhouse.json";

export const CHECKS = exhibitChecks(cases, {
  bare: {
    tex: String.raw`T_e = \Bigl[\frac{S\,(1 - \alpha)}{4\sigma}\Bigr]^{1/4}`,
    symbols: [
      { tex: "T_e", key: "greenhouse_Te", unit: "K" },
      { tex: "S", key: "greenhouse_S", unit: "W/m²" },
      { tex: String.raw`\alpha`, key: "greenhouse_alpha" },
      { tex: String.raw`\sigma`, key: "greenhouse_sigma", unit: "W/(m²·K⁴)" },
    ],
  },
  earth: {
    tex: String.raw`T_s = \Bigl[\frac{S\,(1 - \alpha)}{4\sigma}\cdot\frac{1}{1 - \varepsilon/2}\Bigr]^{1/4}, \qquad T_a = \frac{T_s}{2^{1/4}}`,
    symbols: [
      { tex: "T_s", key: "greenhouse_Ts", unit: "K" },
      { tex: "T_a", key: "greenhouse_Ta", unit: "K" },
      { tex: String.raw`\varepsilon`, key: "greenhouse_eps" },
      { tex: "S", key: "greenhouse_S", unit: "W/m²" },
      { tex: String.raw`\alpha`, key: "greenhouse_alpha" },
      { tex: String.raw`\sigma`, key: "greenhouse_sigma", unit: "W/(m²·K⁴)" },
    ],
  },
  window: {
    tex: String.raw`\Delta F = 5.35\ \mathrm{W/m^2}\cdot\ln\frac{C}{C_0} = \Delta\varepsilon\,\bigl(\sigma T_s^4 - \sigma T_a^4\bigr)`,
    symbols: [
      { tex: String.raw`\Delta F`, key: "greenhouse_dF", unit: "W/m²" },
      { tex: "C, C_0", key: "greenhouse_C", unit: "ppm" },
      { tex: String.raw`\Delta\varepsilon`, key: "greenhouse_deps" },
      { tex: "T_s", key: "greenhouse_Ts", unit: "K" },
      { tex: "T_a", key: "greenhouse_Ta", unit: "K" },
    ],
  },
  vapour: {
    tex: String.raw`\Delta T_s \approx 2.4\ \mathrm{K}`,
    symbols: [{ tex: String.raw`\Delta T_s`, key: "greenhouse_dTs", unit: "K" }],
  },
  effect: {
    tex: String.raw`G = \mathrm{SLR} - \mathrm{OLR} \approx 398 - 239 = 159\ \mathrm{W/m^2}`,
    symbols: [
      { tex: "G", key: "greenhouse_G", unit: "W/m²" },
      { tex: String.raw`\mathrm{SLR}`, key: "greenhouse_SLR", unit: "W/m²" },
      { tex: String.raw`\mathrm{OLR}`, key: "greenhouse_OLR", unit: "W/m²" },
    ],
  },
  course: {
    tex: String.raw`C\,\frac{\mathrm{d}T}{\mathrm{d}t} = b\,(T_\infty^4 - T^4) \;\Rightarrow\; \frac{b\,t}{C} = F(T) - F(T_0), \quad F(T) = \frac{1}{4T_\infty^3}\Bigl[\ln\frac{T_\infty + T}{T_\infty - T} + 2\arctan\frac{T}{T_\infty}\Bigr]`,
    symbols: [
      { tex: "C", key: "greenhouse_cap", unit: "J/(m²·K)" },
      { tex: "b", key: "greenhouse_b", unit: "W/(m²·K⁴)" },
      { tex: "T, T_0", key: "greenhouse_T", unit: "K" },
      { tex: String.raw`T_\infty`, key: "greenhouse_Tinf", unit: "K" },
      { tex: "t", key: "greenhouse_t", unit: "s" },
    ],
  },
});
