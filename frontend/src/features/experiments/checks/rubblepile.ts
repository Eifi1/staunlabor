import { exhibitChecks } from "../check-types";
import cases from "./rubblepile.json";

export const CHECKS = exhibitChecks(cases, {
  barrier: {
    tex: String.raw`P_\mathrm{c} \approx \frac{3.3\ \text{h}}{\sqrt{\rho}}`,
    symbols: [
      { tex: String.raw`P_\mathrm{c}`, key: "rubblepile_P_c", unit: "h" },
      { tex: String.raw`\rho`, key: "rubblepile_rho", unit: "g/cm³" },
    ],
  },
  satellite: {
    tex: String.raw`\begin{gathered} \frac{v^2}{R} = \frac{G\,M}{R^2} \\ M = \tfrac43\,\pi\,\rho\,R^3 \end{gathered}`,
    symbols: [
      { tex: "v", key: "rubblepile_v", unit: "m/s" },
      { tex: "R", key: "rubblepile_R", unit: "m" },
      { tex: "G", key: "rubblepile_G", unit: "N·m²/kg²" },
      { tex: "M", key: "rubblepile_M", unit: "kg" },
      { tex: String.raw`\rho`, key: "rubblepile_rho", unit: "kg/m³" },
    ],
  },
  escape: {
    tex: String.raw`\begin{gathered} P = \frac{2\pi\,R}{\sqrt2\,v} \\ v = \sqrt{\frac{G\,M}{R}} \end{gathered}`,
    symbols: [
      { tex: "P", key: "rubblepile_P", unit: "s" },
      { tex: "R", key: "rubblepile_R", unit: "m" },
      { tex: "v", key: "rubblepile_v", unit: "m/s" },
      { tex: "G", key: "rubblepile_G", unit: "N·m²/kg²" },
      { tex: "M", key: "rubblepile_M", unit: "kg" },
    ],
  },
  boulder: {
    tex: String.raw`\begin{aligned} \frac{c}{r} &= \tfrac23\,\rho_\mathrm{s}\,R\,\omega^2 \\ &\quad - \tfrac{8\pi}{9}\,G\,\rho_\mathrm{s}\,\rho\,R \end{aligned}`,
    symbols: [
      { tex: "c", key: "rubblepile_c", unit: "Pa" },
      { tex: "r", key: "rubblepile_r", unit: "m" },
      { tex: String.raw`\rho_\mathrm{s}`, key: "rubblepile_rho_s", unit: "kg/m³" },
      { tex: "R", key: "rubblepile_R", unit: "m" },
      { tex: String.raw`\omega`, key: "rubblepile_omega", unit: "1/s" },
      { tex: "G", key: "rubblepile_G", unit: "N·m²/kg²" },
      { tex: String.raw`\rho`, key: "rubblepile_rho", unit: "kg/m³" },
    ],
  },
  orbit: {
    tex: String.raw`\begin{gathered} \frac{\mathrm{d}\vec v}{\mathrm{d}t} = -\frac{G\,M}{|\vec r|^3}\,\vec r \\ h = \frac{\max|\vec r|}{R} \end{gathered}`,
    symbols: [
      { tex: String.raw`\vec v`, key: "rubblepile_vv", unit: "m/s" },
      { tex: "t", key: "rubblepile_t", unit: "s" },
      { tex: "G", key: "rubblepile_G", unit: "N·m²/kg²" },
      { tex: "M", key: "rubblepile_M", unit: "kg" },
      { tex: String.raw`\vec r`, key: "rubblepile_vr", unit: "m" },
      { tex: "h", key: "rubblepile_h" },
      { tex: "R", key: "rubblepile_R", unit: "m" },
    ],
  },
  halves: {
    tex: String.raw`\begin{gathered} \sigma = \frac{1}{\pi R^2}\sum_k m_k\,a_k \\ a_k = \bigl(\omega^2 - \tfrac43\,\pi\,G\,\rho\bigr)\,x_k \end{gathered}`,
    symbols: [
      { tex: String.raw`\sigma`, key: "rubblepile_sigma", unit: "Pa" },
      { tex: "R", key: "rubblepile_R", unit: "m" },
      { tex: "m_k", key: "rubblepile_m_k", unit: "kg" },
      { tex: "a_k", key: "rubblepile_a_k", unit: "m/s²" },
      { tex: "x_k", key: "rubblepile_x_k", unit: "m" },
      { tex: String.raw`\omega`, key: "rubblepile_omega", unit: "1/s" },
      { tex: "G", key: "rubblepile_G", unit: "N·m²/kg²" },
      { tex: String.raw`\rho`, key: "rubblepile_rho", unit: "kg/m³" },
    ],
  },
});
