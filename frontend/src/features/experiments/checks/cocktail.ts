import { exhibitChecks } from "../check-types";
import cases from "./cocktail.json";

const G = { tex: "G", key: "cocktail_G", unit: "dB" };
const K = { tex: "k", key: "cocktail_k" };
const PITCH = { tex: "f", key: "cocktail_f", unit: "Hz" };
const PHASE = { tex: String.raw`\Delta\varphi`, key: "cocktail_phase", unit: "°" };
const RHO = { tex: String.raw`\rho`, key: "cocktail_rho" };

/** The tone turned over in one ear, the noise the same in both. */
const flipped = {
  tex: String.raw`G = 10\,\lg\frac{k + 1}{k - 1}`,
  symbols: [G, K],
};

export const CHECKS = exhibitChecks(cases, {
  low: flipped,
  middle: flipped,
  higher: flipped,
  behind: {
    tex: String.raw`\begin{gathered} \Delta\varphi = 0,\ \rho = 1 \\ \Rightarrow\ G = 10\,\lg\frac{k - 1}{k - 1} = 0 \end{gathered}`,
    symbols: [PHASE, RHO, G, K],
  },
  echo: {
    tex: String.raw`\begin{gathered} \Delta\varphi = 180°,\ \rho = 0 \\ \Rightarrow\ G = 10\,\lg\frac{k + 1}{k} \end{gathered}`,
    symbols: [PHASE, RHO, G, K],
  },
  errors: {
    tex: String.raw`\begin{aligned} P(\alpha) &= 2\,(1 + 0.25^2) \\ &\quad - 2\,\overline{\cos(\alpha + 2\pi f\,\delta)} \\ G &= 10\,\lg\frac{P(\Delta\varphi)}{P(0)} \end{aligned}`,
    symbols: [
      { tex: "P", key: "cocktail_P" },
      { tex: String.raw`\alpha`, key: "cocktail_alpha", unit: "°" },
      PITCH,
      { tex: String.raw`\delta`, key: "cocktail_delta", unit: "s" },
      G,
      PHASE,
    ],
  },
});
