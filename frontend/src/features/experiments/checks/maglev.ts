import { exhibitChecks } from "../check-types";
import cases from "./maglev.json";

export const CHECKS = exhibitChecks(cases, {
  power: {
    tex: String.raw`\begin{aligned} P &= \frac{m\,g\,v}{q} \\ &= \frac{40\,000 \cdot 9.807 \cdot 138.9}{200} \end{aligned}`,
    symbols: [
      { tex: "P", key: "maglev_P", unit: "W" },
      { tex: "m", key: "maglev_m", unit: "kg" },
      { tex: "g", key: "maglev_g", unit: "m/s²" },
      { tex: "v", key: "maglev_v", unit: "m/s" },
      { tex: "q", key: "maglev_q" },
    ],
  },
  walk: {
    tex: String.raw`v_t = \frac{1}{K} = 1\ \mathrm{m/s} = 3.6\ \mathrm{km/h}`,
    symbols: [
      { tex: "v_t", key: "maglev_vt", unit: "m/s" },
      { tex: "K", key: "maglev_K", unit: "N/W" },
    ],
  },
  eighty: {
    tex: String.raw`\frac{F}{F_\infty} = \frac{1}{1 + (v_t/v)^2} = \frac{1}{1 + \frac14}`,
    symbols: [
      { tex: "F", key: "maglev_F", unit: "N" },
      { tex: String.raw`F_\infty`, key: "maglev_Finf", unit: "N" },
      { tex: "v_t", key: "maglev_vt", unit: "m/s" },
      { tex: "v", key: "maglev_v", unit: "m/s" },
    ],
  },
  most: {
    tex: String.raw`\frac{F_\infty}{g} = \frac{A\,B_0^2}{\mu_0\,g}\,e^{-2ky}`,
    symbols: [
      { tex: String.raw`F_\infty`, key: "maglev_Finf", unit: "N" },
      { tex: "g", key: "maglev_g", unit: "m/s²" },
      { tex: "A", key: "maglev_A", unit: "m²" },
      { tex: "B_0", key: "maglev_B0", unit: "T" },
      { tex: String.raw`\mu_0`, key: "maglev_mu0", unit: "N/A²" },
      { tex: "k", key: "maglev_k", unit: "1/m" },
      { tex: "y", key: "maglev_y", unit: "m" },
    ],
  },
  takeoff: {
    tex: String.raw`v = \frac{v_t}{\sqrt{F_\infty/(m\,g) - 1}}`,
    symbols: [
      { tex: "v", key: "maglev_v", unit: "m/s" },
      { tex: "v_t", key: "maglev_vt", unit: "m/s" },
      { tex: String.raw`F_\infty`, key: "maglev_Finf", unit: "N" },
      { tex: "m", key: "maglev_m", unit: "kg" },
      { tex: "g", key: "maglev_g", unit: "m/s²" },
    ],
  },
  height: {
    tex: String.raw`y = \frac{1}{2k}\,\ln\frac{A\,B_0^2}{\mu_0\,m\,g}`,
    symbols: [
      { tex: "y", key: "maglev_y", unit: "m" },
      { tex: "k", key: "maglev_k", unit: "1/m" },
      { tex: "A", key: "maglev_A", unit: "m²" },
      { tex: "B_0", key: "maglev_B0", unit: "T" },
      { tex: String.raw`\mu_0`, key: "maglev_mu0", unit: "N/A²" },
      { tex: "m", key: "maglev_m", unit: "kg" },
      { tex: "g", key: "maglev_g", unit: "m/s²" },
    ],
  },
});
