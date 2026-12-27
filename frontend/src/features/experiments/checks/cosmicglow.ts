import { exhibitChecks } from "../check-types";
import cases from "./cosmicglow.json";

/** The age by the growth of space, which three cases share. */
const AGE = {
  tex: String.raw`\begin{gathered} t = \int_0^a \frac{da'}{a'\,H(a')} \\ H = H_0\sqrt{\frac{\Omega_\mathrm{r}}{a^4} + \frac{\Omega_\mathrm{m}}{a^3} + \Omega_\Lambda} \end{gathered}`,
  symbols: [
    { tex: "t", key: "cosmicglow_t", unit: "s" },
    { tex: "a", key: "cosmicglow_a" },
    { tex: "H", key: "cosmicglow_H", unit: "1/s" },
    { tex: "H_0", key: "cosmicglow_H0", unit: "1/s" },
    { tex: String.raw`\Omega_\mathrm{r}`, key: "cosmicglow_Or" },
    { tex: String.raw`\Omega_\mathrm{m}`, key: "cosmicglow_Om" },
    { tex: String.raw`\Omega_\Lambda`, key: "cosmicglow_OL" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  photons: {
    tex: String.raw`n = 16\pi\,\zeta(3)\left(\frac{kT}{hc}\right)^3`,
    symbols: [
      { tex: "n", key: "cosmicglow_n", unit: "1/m³" },
      { tex: String.raw`\zeta(3)`, key: "cosmicglow_zeta" },
      { tex: "T", key: "cosmicglow_T", unit: "K" },
      { tex: "k", key: "cosmicglow_k", unit: "J/K" },
      { tex: "h", key: "cosmicglow_h", unit: "J·s" },
      { tex: "c", key: "cosmicglow_c", unit: "m/s" },
    ],
  },
  clearing: AGE,
  spectrum: {
    tex: String.raw`B_\nu = \frac{2hc\,\tilde\nu^3}{e^{hc\tilde\nu/(kT)} - 1}`,
    symbols: [
      { tex: String.raw`B_\nu`, key: "cosmicglow_Bnu", unit: "W/(m²·sr·Hz)" },
      { tex: String.raw`\tilde\nu`, key: "cosmicglow_waves", unit: "1/m" },
      { tex: "T", key: "cosmicglow_T", unit: "K" },
      { tex: "h", key: "cosmicglow_h", unit: "J·s" },
      { tex: "c", key: "cosmicglow_c", unit: "m/s" },
      { tex: "k", key: "cosmicglow_k", unit: "J/K" },
    ],
  },
  cloud: {
    tex: String.raw`T = \frac{T_1}{s}`,
    symbols: [
      { tex: "T", key: "cosmicglow_T", unit: "K" },
      { tex: "T_1", key: "cosmicglow_T1", unit: "K" },
      { tex: "s", key: "cosmicglow_s" },
    ],
  },
  water: AGE,
  dark: AGE,
});
