import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./flamecolour.json";

/** One atom's brightness to the eye, for the flame's two counts of atoms. */
const FLAMECOLOUR_ATOMS: CheckSymbol[] = [
  { tex: "n", key: "flamecolour_n" },
  { tex: "H", key: "flamecolour_H" },
  { tex: "g", key: "flamecolour_g" },
  { tex: "E", key: "flamecolour_E", unit: "eV" },
  { tex: "k", key: "flamecolour_k", unit: "eV/K" },
  { tex: "T", key: "flamecolour_T", unit: "K" },
  { tex: "A", key: "flamecolour_A", unit: "1/s" },
  { tex: "V", key: "flamecolour_V" },
  { tex: String.raw`\lambda`, key: "flamecolour_lambda", unit: "nm" },
];

export const CHECKS = exhibitChecks(cases, {
  warmer: {
    tex: String.raw`\frac{(N^*/N)_{2510}}{(N^*/N)_{2500}} = e^{\frac{E}{k}\left(\frac{1}{2500} - \frac{1}{2510}\right)}`,
    symbols: [
      { tex: "N^*/N", key: "flamecolour_share" },
      { tex: "E", key: "flamecolour_E", unit: "eV" },
      { tex: "k", key: "flamecolour_k", unit: "eV/K" },
    ],
  },
  lamp: {
    tex: String.raw`\tau = \frac{\sum_\lambda P_\lambda V_\lambda\,\tau_\lambda}{\sum_\lambda P_\lambda V_\lambda}`,
    symbols: [
      { tex: String.raw`\tau`, key: "flamecolour_tau" },
      { tex: String.raw`P_\lambda`, key: "flamecolour_P" },
      { tex: String.raw`V_\lambda`, key: "flamecolour_V" },
      { tex: String.raw`\tau_\lambda`, key: "flamecolour_taul" },
    ],
  },
  ready: {
    tex: String.raw`\frac{N^*}{N} = 2\,e^{-E_2/(k\,T)} + e^{-E_1/(k\,T)}`,
    symbols: [
      { tex: "N^*/N", key: "flamecolour_share" },
      { tex: "E_1, E_2", key: "flamecolour_E", unit: "eV" },
      { tex: "k", key: "flamecolour_k", unit: "eV/K" },
      { tex: "T", key: "flamecolour_T", unit: "K" },
    ],
  },
  potassium: {
    tex: String.raw`\begin{aligned} n &= \frac{H_\text{Na}}{H_\text{K}} \\ H &= \sum \frac{g}{2}\,e^{-E/(k\,T)}\,\frac{A\,V}{\lambda} \end{aligned}`,
    symbols: FLAMECOLOUR_ATOMS,
  },
  lithium: {
    tex: String.raw`\begin{aligned} n &= \frac{H_\text{Na}}{H_\text{Li}} \\ H &= \sum \frac{g}{2}\,e^{-E/(k\,T)}\,\frac{A\,V}{\lambda} \end{aligned}`,
    symbols: FLAMECOLOUR_ATOMS,
  },
  glass: {
    tex: String.raw`s' = \frac{0.99\,\tau_\text{Na}}{0.99\,\tau_\text{Na} + 0.01\,\tau_\text{K}}`,
    symbols: [
      { tex: "s'", key: "flamecolour_sprime" },
      { tex: String.raw`\tau_\text{Na}, \tau_\text{K}`, key: "flamecolour_tauM" },
    ],
  },
});
