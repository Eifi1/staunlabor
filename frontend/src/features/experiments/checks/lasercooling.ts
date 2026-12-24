import { exhibitChecks } from "../check-types";
import cases from "./lasercooling.json";

export const CHECKS = exhibitChecks(cases, {
  recoil: {
    tex: String.raw`v_r = \frac{h}{m\,\lambda} = 5.8845\ \text{mm/s}`,
    symbols: [
      { tex: "v_r", key: "lasercooling_vr", unit: "m/s" },
      { tex: "h", key: "lasercooling_h", unit: "J·s" },
      { tex: "m", key: "lasercooling_m", unit: "kg" },
      { tex: String.raw`\lambda`, key: "lasercooling_lambda", unit: "m" },
    ],
  },
  limit: {
    tex: String.raw`T_D = \frac{\hbar\,\Gamma}{2\,k_B} = 145.57\ \mu\text{K}`,
    symbols: [
      { tex: "T_D", key: "lasercooling_TD", unit: "K" },
      { tex: String.raw`\hbar`, key: "lasercooling_hbar", unit: "J·s" },
      { tex: String.raw`\Gamma`, key: "lasercooling_Gamma", unit: "1/s" },
      { tex: "k_B", key: "lasercooling_kB", unit: "J/K" },
    ],
  },
  photons: {
    tex: String.raw`\begin{aligned} N &= \frac{\Gamma}{2} \cdot \frac{6s}{1 + 6s} \\ &= \frac{38.117 \cdot 10^6}{2\ \text{s}} \cdot \frac{0.6}{1.6} \end{aligned}`,
    symbols: [
      { tex: "N", key: "lasercooling_N", unit: "1/s" },
      { tex: String.raw`\Gamma`, key: "lasercooling_Gamma", unit: "1/s" },
      { tex: "s", key: "lasercooling_s" },
    ],
  },
  tuned: {
    tex: String.raw`\begin{aligned} T &= T_D\,\frac{1 + 6s + (2\delta/\Gamma)^2}{4\,|\delta|/\Gamma} \\ &= T_D \cdot \frac{1 + 0.6 + 4}{4} \end{aligned}`,
    symbols: [
      { tex: "T", key: "lasercooling_T", unit: "K" },
      { tex: "T_D", key: "lasercooling_TD", unit: "K" },
      { tex: "s", key: "lasercooling_s" },
      { tex: String.raw`\delta`, key: "lasercooling_delta", unit: "1/s" },
      { tex: String.raw`\Gamma`, key: "lasercooling_Gamma", unit: "1/s" },
    ],
  },
  sodium: {
    tex: String.raw`T_D \approx 240\ \mu\text{K}`,
    symbols: [{ tex: "T_D", key: "lasercooling_TD", unit: "K" }],
  },
  stop: {
    tex: String.raw`\begin{aligned} n &= \frac{m\,v}{h/\lambda} \\ &= \frac{3.608 \cdot 10^{-23}}{8.492 \cdot 10^{-28}} \end{aligned}`,
    symbols: [
      { tex: "n", key: "lasercooling_n" },
      { tex: "m", key: "lasercooling_m", unit: "kg" },
      { tex: "v", key: "lasercooling_v", unit: "m/s" },
      { tex: "h", key: "lasercooling_h", unit: "J·s" },
      { tex: String.raw`\lambda`, key: "lasercooling_lambda", unit: "m" },
    ],
  },
});
