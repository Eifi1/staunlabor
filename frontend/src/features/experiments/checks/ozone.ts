import { exhibitChecks } from "../check-types";
import cases from "./ozone.json";

export const CHECKS = exhibitChecks(cases, {
  through: {
    tex: String.raw`T = e^{-\sigma N} = e^{-2.83} = 5.9\,\%`,
    symbols: [
      { tex: "T", key: "ozone_T" },
      { tex: String.raw`\sigma`, key: "ozone_sigma", unit: "cm²" },
      { tex: "N", key: "ozone_N", unit: "cm⁻²" },
    ],
  },
  atom: {
    tex: String.raw`\tau = \frac{1}{k_2 \cdot 0.21\,n^2} = 0.055\,\mathrm{s}`,
    symbols: [
      { tex: String.raw`\tau`, key: "ozone_tau", unit: "s" },
      { tex: "k_2", key: "ozone_k2", unit: "cm⁶/s" },
      { tex: "n", key: "ozone_n", unit: "cm⁻³" },
    ],
  },
  catch: {
    tex: String.raw`r = \frac{k_\mathrm{ClO}}{k_4} = \frac{3.7 \cdot 10^{-11}}{8.0 \cdot 10^{-15}} = 4625`,
    symbols: [
      { tex: "r", key: "ozone_r" },
      { tex: String.raw`k_\mathrm{ClO}`, key: "ozone_kClO", unit: "cm³/s" },
      { tex: "k_4", key: "ozone_k4", unit: "cm³/s" },
    ],
  },
  chapman: {
    tex: String.raw`F \gtrsim 2`,
    symbols: [{ tex: "F", key: "ozone_F" }],
  },
  renewed: {
    tex: String.raw`A \approx 12\,\%`,
    symbols: [{ tex: "A", key: "ozone_A" }],
  },
  halved: {
    tex: String.raw`B \approx 2`,
    symbols: [{ tex: "B", key: "ozone_B" }],
  },
});
