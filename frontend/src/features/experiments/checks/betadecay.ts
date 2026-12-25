import { exhibitChecks } from "../check-types";
import cases from "./betadecay.json";

/** The mean energy, the same formula for every nucleus. */
const MEAN = String.raw`\begin{aligned} \overline{T} &= \frac{\int_0^{E_0} T\,N(T)\,\mathrm{d}T}{\int_0^{E_0} N(T)\,\mathrm{d}T} \\ N(T) &= C\,F\,p\,W\,(E_0 - T)^2 \end{aligned}`;
const MEAN_SYMBOLS = [
  { tex: String.raw`\overline{T}`, key: "betadecay_mean", unit: "keV" },
  { tex: "T", key: "betadecay_T", unit: "keV" },
  { tex: "E_0", key: "betadecay_E0", unit: "keV" },
  { tex: "N", key: "betadecay_N" },
  { tex: "C", key: "betadecay_C" },
  { tex: "F", key: "betadecay_F" },
  { tex: "p", key: "betadecay_p" },
  { tex: "W", key: "betadecay_W" },
];

export const CHECKS = exhibitChecks(cases, {
  heat: { tex: MEAN, symbols: MEAN_SYMBOLS },
  tritium: { tex: MEAN, symbols: MEAN_SYMBOLS },
  carbon: { tex: MEAN, symbols: MEAN_SYMBOLS },
  phosphorus: { tex: MEAN, symbols: MEAN_SYMBOLS },
  pull: {
    tex: String.raw`\begin{aligned} F &\approx \frac{2\pi\eta}{1 - e^{-2\pi\eta}} \\ &\quad \cdot (1.002037 - 0.001427\,\beta) \\ \eta &= \frac{\alpha Z}{\beta} \end{aligned}`,
    symbols: [
      { tex: "F", key: "betadecay_F" },
      { tex: String.raw`\eta`, key: "betadecay_eta" },
      { tex: String.raw`\beta`, key: "betadecay_beta" },
      { tex: String.raw`\alpha`, key: "betadecay_alpha" },
      { tex: "Z", key: "betadecay_Z" },
    ],
  },
  mass: {
    tex: String.raw`\begin{aligned} K &= \sqrt{\varepsilon\,\sqrt{\varepsilon^2 - m^2}} \\ \varepsilon &= 2\ \text{eV}, \quad m = 1\ \text{eV} \end{aligned}`,
    symbols: [
      { tex: "K", key: "betadecay_K", unit: "eV" },
      { tex: String.raw`\varepsilon`, key: "betadecay_eps", unit: "eV" },
      { tex: "m", key: "betadecay_m", unit: "eV" },
    ],
  },
});
