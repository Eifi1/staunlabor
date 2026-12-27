import { exhibitChecks } from "../check-types";
import cases from "./chimneyspiral.json";

const ACROSS = { tex: "b", key: "chimneyspiral_b", unit: "m" };
const BEAT = { tex: "n", key: "chimneyspiral_n", unit: "Hz" };
const STROUHAL = { tex: String.raw`\mathrm{St}`, key: "chimneyspiral_St" };
const SCRUTON = { tex: String.raw`\mathrm{Sc}`, key: "chimneyspiral_Sc" };
const COVERED = { tex: "s", key: "chimneyspiral_s" };
const SWAY = { tex: "y", key: "chimneyspiral_y", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  critical: {
    tex: String.raw`\begin{gathered} n = \frac{1000\,b}{h^2}\sqrt{\frac{W_s}{W_t}} = 1.355\ \text{Hz} \\[4pt] U_c = \frac{b\,n}{\mathrm{St}}, \quad \mathrm{St} = 0.2 \end{gathered}`,
    symbols: [
      BEAT,
      ACROSS,
      { tex: "h", key: "chimneyspiral_h", unit: "m" },
      { tex: "W_s", key: "chimneyspiral_Ws", unit: "kg/m" },
      { tex: "W_t", key: "chimneyspiral_Wt", unit: "kg/m" },
      { tex: "U_c", key: "chimneyspiral_Uc", unit: "m/s" },
      STROUHAL,
    ],
  },
  scruton: {
    tex: String.raw`\begin{gathered} \mathrm{Sc} = \frac{2\,\delta_s\,m}{\rho\,b^2} \\[4pt] \delta_s = 0.02, \quad m = 80\ \text{kg/m} \end{gathered}`,
    symbols: [
      SCRUTON,
      { tex: String.raw`\delta_s`, key: "chimneyspiral_ds" },
      { tex: "m", key: "chimneyspiral_m", unit: "kg/m" },
      { tex: String.raw`\rho`, key: "chimneyspiral_rho", unit: "kg/m³" },
      ACROSS,
    ],
  },
  spiral: {
    tex: String.raw`\alpha = (1 - s)^3, \quad s = 0.3`,
    symbols: [{ tex: String.raw`\alpha`, key: "chimneyspiral_alpha" }, COVERED],
  },
  upper_half: {
    tex: String.raw`\begin{gathered} K_W = 3s\left(1 - s + \tfrac{s^2}{3}\right) \\ = 1 - (1 - s)^3, \quad s = 0.5 \end{gathered}`,
    symbols: [{ tex: "K_W", key: "chimneyspiral_KW" }, COVERED],
  },
  standard: {
    tex: String.raw`\begin{gathered} \frac{y}{b} = \frac{K\,K_W\,c_{\mathrm{lat}}}{\mathrm{St}^2\,\mathrm{Sc}} \\[4pt] \mathrm{St} = 0.18, \quad K = 0.13 \\ c_{\mathrm{lat}} = 0.7 \end{gathered}`,
    symbols: [
      SWAY,
      ACROSS,
      { tex: "K", key: "chimneyspiral_K" },
      { tex: "K_W", key: "chimneyspiral_KW" },
      { tex: String.raw`c_{\mathrm{lat}}`, key: "chimneyspiral_clat" },
      STROUHAL,
      SCRUTON,
    ],
  },
  from_rest: {
    tex: String.raw`\begin{gathered} \frac{y}{b} = \frac{2M}{\lambda}\sqrt{1 + \frac{A\,\beta\,M}{\varepsilon\,\lambda}} \\[4pt] \frac{A}{\varepsilon} = 40, \quad \beta = 0.6 \end{gathered}`,
    symbols: [
      SWAY,
      ACROSS,
      { tex: "M", key: "chimneyspiral_M" },
      { tex: String.raw`\lambda`, key: "chimneyspiral_lambda" },
      { tex: "A", key: "chimneyspiral_A" },
      { tex: String.raw`\beta`, key: "chimneyspiral_beta" },
      { tex: String.raw`\varepsilon`, key: "chimneyspiral_eps" },
    ],
  },
});
