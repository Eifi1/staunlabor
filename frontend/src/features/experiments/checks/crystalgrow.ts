import { exhibitChecks } from "../check-types";
import cases from "./crystalgrow.json";

export const CHECKS = exhibitChecks(cases, {
  capillary: {
    tex: String.raw`\begin{aligned} t &= \frac{1}{J\,V} = 1\ \text{h}, \qquad V = 5\ \mu\text{l} \\ J &= A\,e^{-\Delta G^*/kT} \end{aligned}`,
    symbols: [
      { tex: "t", key: "crystalgrow_t", unit: "s" },
      { tex: "J", key: "crystalgrow_J", unit: "1/(m³·s)" },
      { tex: "V", key: "crystalgrow_V", unit: "m³" },
      { tex: "A", key: "crystalgrow_A", unit: "1/(m³·s)" },
      { tex: String.raw`\Delta G^*`, key: "crystalgrow_dG", unit: "J" },
      { tex: "kT", key: "crystalgrow_kT", unit: "J" },
    ],
  },
  radius: {
    tex: String.raw`\begin{aligned} r^* &= \frac{2\gamma}{\rho \cdot 2\,kT\,\ln(y\,S)} \\ y &= \frac{2.1889}{1 + e^{-2.147\,(S - 1.241)}} \end{aligned}`,
    symbols: [
      { tex: "r^*", key: "crystalgrow_r", unit: "m" },
      { tex: String.raw`\gamma`, key: "crystalgrow_gamma", unit: "J/m²" },
      { tex: String.raw`\rho`, key: "crystalgrow_rho", unit: "1/m³" },
      { tex: "kT", key: "crystalgrow_kT", unit: "J" },
      { tex: "y", key: "crystalgrow_y" },
      { tex: "S", key: "crystalgrow_S" },
    ],
  },
  barrier: {
    tex: String.raw`\begin{aligned} \Delta G^* &= \frac{16\pi\,\gamma^3}{3\,(\rho\,\Delta\mu)^2} \\ \Delta\mu &= 2\,kT \cdot 1.86\,\ln 1.4 \end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta G^*`, key: "crystalgrow_dG", unit: "J" },
      { tex: String.raw`\gamma`, key: "crystalgrow_gamma", unit: "J/m²" },
      { tex: String.raw`\rho`, key: "crystalgrow_rho", unit: "1/m³" },
      { tex: String.raw`\Delta\mu`, key: "crystalgrow_dmu", unit: "J" },
      { tex: "kT", key: "crystalgrow_kT", unit: "J" },
    ],
  },
  pairs: {
    tex: String.raw`\begin{aligned} n &= \tfrac{4}{3}\pi\,{r^*}^3 \cdot \frac{4}{a^3} \\ a &= 564.02\ \text{pm} \end{aligned}`,
    symbols: [
      { tex: "n", key: "crystalgrow_n" },
      { tex: "r^*", key: "crystalgrow_r", unit: "m" },
      { tex: "a", key: "crystalgrow_a", unit: "m" },
    ],
  },
  salt: {
    tex: String.raw`m = (S - 1) \cdot 358.9\ \text{g}`,
    symbols: [
      { tex: "m", key: "crystalgrow_m", unit: "g" },
      { tex: "S", key: "crystalgrow_S" },
    ],
  },
});
