import { exhibitChecks } from "../check-types";
import cases from "./thermos.json";

export const CHECKS = exhibitChecks(cases, {
  silver: {
    tex: String.raw`P_S = A\,\sigma\,\frac{T^4 - T_w^4}{2/\varepsilon - 1} = 0.0500 \cdot \sigma \cdot \frac{368.15^4 - 293.78^4}{99}`,
    symbols: [
      { tex: "P_S", key: "thermos_PS", unit: "W" },
      { tex: "A", key: "thermos_A", unit: "m²" },
      { tex: String.raw`\sigma`, key: "thermos_sigma", unit: "W/(m²·K⁴)" },
      { tex: "T", key: "thermos_T", unit: "K" },
      { tex: "T_w", key: "thermos_Tw", unit: "K" },
      { tex: String.raw`\varepsilon`, key: "thermos_eps" },
    ],
  },
  glass: {
    tex: String.raw`P_S = A\,\sigma\,\frac{T^4 - T_w^4}{2/\varepsilon - 1} = 0.0500 \cdot \sigma \cdot \frac{368.15^4 - 326.39^4}{1.198}`,
    symbols: [
      { tex: "P_S", key: "thermos_PS", unit: "W" },
      { tex: "A", key: "thermos_A", unit: "m²" },
      { tex: String.raw`\sigma`, key: "thermos_sigma", unit: "W/(m²·K⁴)" },
      { tex: "T", key: "thermos_T", unit: "K" },
      { tex: "T_w", key: "thermos_Tw", unit: "K" },
      { tex: String.raw`\varepsilon`, key: "thermos_eps" },
    ],
  },
  thin: {
    tex: String.raw`\frac{k}{k_0} = \frac{1}{1 + C\,T_L/(p\,d)}`,
    symbols: [
      { tex: "k", key: "thermos_k", unit: "W/(m·K)" },
      { tex: "k_0", key: "thermos_k0", unit: "W/(m·K)" },
      { tex: "C", key: "thermos_C", unit: "m·K/N" },
      { tex: "T_L", key: "thermos_TL", unit: "K" },
      { tex: "p", key: "thermos_p", unit: "Pa" },
      { tex: "d", key: "thermos_d", unit: "m" },
    ],
  },
  promise: {
    tex: String.raw`m\,c\,\frac{\mathrm{d}T}{\mathrm{d}t} = -(P_L + P_S + P_H)`,
    symbols: [
      { tex: "m", key: "thermos_m", unit: "kg" },
      { tex: "c", key: "thermos_c", unit: "J/(kg·K)" },
      { tex: "T", key: "thermos_T", unit: "K" },
      { tex: "t", key: "thermos_t", unit: "s" },
      { tex: "P_L", key: "thermos_PL", unit: "W" },
      { tex: "P_S", key: "thermos_PS", unit: "W" },
      { tex: "P_H", key: "thermos_PH", unit: "W" },
    ],
  },
  cold: {
    tex: String.raw`T = T_a + (T_0 - T_a)\,e^{-K\,t/(m\,c)}, \quad K = G + \frac{4\,A\,\sigma\,\bar T^3}{2/\varepsilon - 1}`,
    symbols: [
      { tex: "T", key: "thermos_T", unit: "K" },
      { tex: "T_a", key: "thermos_Ta", unit: "K" },
      { tex: "T_0", key: "thermos_T0", unit: "K" },
      { tex: "t", key: "thermos_t", unit: "s" },
      { tex: "m", key: "thermos_m", unit: "kg" },
      { tex: "c", key: "thermos_c", unit: "J/(kg·K)" },
      { tex: "K", key: "thermos_K", unit: "W/K" },
      { tex: "G", key: "thermos_G", unit: "W/K" },
      { tex: "A", key: "thermos_A", unit: "m²" },
      { tex: String.raw`\sigma`, key: "thermos_sigma", unit: "W/(m²·K⁴)" },
      { tex: String.raw`\bar T`, key: "thermos_Tm", unit: "K" },
      { tex: String.raw`\varepsilon`, key: "thermos_eps" },
    ],
  },
  day: {
    tex: String.raw`T = T_a + (T_0 - T_a)\,e^{-K\,t/(m\,c)}, \quad K = G + \frac{4\,A\,\sigma\,\bar T^3}{2/\varepsilon - 1}`,
    symbols: [
      { tex: "T", key: "thermos_T", unit: "K" },
      { tex: "T_a", key: "thermos_Ta", unit: "K" },
      { tex: "T_0", key: "thermos_T0", unit: "K" },
      { tex: "t", key: "thermos_t", unit: "s" },
      { tex: "m", key: "thermos_m", unit: "kg" },
      { tex: "c", key: "thermos_c", unit: "J/(kg·K)" },
      { tex: "K", key: "thermos_K", unit: "W/K" },
      { tex: "G", key: "thermos_G", unit: "W/K" },
      { tex: "A", key: "thermos_A", unit: "m²" },
      { tex: String.raw`\sigma`, key: "thermos_sigma", unit: "W/(m²·K⁴)" },
      { tex: String.raw`\bar T`, key: "thermos_Tm", unit: "K" },
      { tex: String.raw`\varepsilon`, key: "thermos_eps" },
    ],
  },
});
