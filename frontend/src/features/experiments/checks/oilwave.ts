import { exhibitChecks } from "../check-types";
import cases from "./oilwave.json";

const E = { tex: "E", key: "oilwave_E", unit: "N/m" };
const RHO = { tex: String.raw`\varrho`, key: "oilwave_rho", unit: "kg/m³" };
const NU = { tex: String.raw`\nu`, key: "oilwave_nu", unit: "m²/s" };
const ETA = { tex: String.raw`\eta`, key: "oilwave_eta", unit: "Pa·s" };
const SIGMA = { tex: String.raw`\sigma`, key: "oilwave_sigma", unit: "N/m" };
const G = { tex: "g", key: "oilwave_g", unit: "m/s²" };
const K = { tex: "k", key: "oilwave_k", unit: "1/m" };
const OMEGA = { tex: String.raw`\omega`, key: "oilwave_omega", unit: "1/s" };
const HALF = { tex: "T", key: "oilwave_T", unit: "s" };

/** Where a wave can live on a viscous fluid with an elastic skin: both stresses on the surface naught. */
const FULL = {
  tex: String.raw`\begin{gathered} (\varrho s + 2\eta k^2 + kA) \\ {} \cdot (\eta m^2 + \eta k^2 + mP) \\ {} = k^2\,(2\eta m + A)(2\eta k + P) \\ m^2 = k^2 + \varrho s/\eta \\ A = \frac{\varrho g + \sigma k^2}{s}, \quad P = \frac{E k^2}{s} \end{gathered}`,
  symbols: [
    { tex: "s", key: "oilwave_s", unit: "1/s" },
    { tex: "m", key: "oilwave_m", unit: "1/m" },
    { tex: "A", key: "oilwave_A", unit: "kg/(m²·s)" },
    { tex: "P", key: "oilwave_P", unit: "kg/(m²·s)" },
    E,
    ETA,
    RHO,
    SIGMA,
    G,
    K,
  ],
};

export const CHECKS = exhibitChecks(cases, {
  best: {
    tex: String.raw`E = \sqrt{2}\,\frac{\varrho\,\sqrt{\nu\,\omega^3}}{k^2}`,
    symbols: [E, RHO, NU, OMEGA, K],
  },
  stiff: {
    tex: String.raw`\begin{gathered} y = \frac{\gamma/(2\sqrt{2})}{2\gamma^2} \\ \gamma = \sqrt{\nu k^2/\omega} \end{gathered}`,
    symbols: [{ tex: "y", key: "oilwave_y" }, { tex: String.raw`\gamma`, key: "oilwave_gamma" }, NU, K, OMEGA],
  },
  fish: {
    tex: String.raw`f = 3.77\ \text{Hz}`,
    symbols: [{ tex: "f", key: "oilwave_f", unit: "Hz" }],
  },
  clean: {
    tex: String.raw`\begin{gathered} T = \frac{\ln 2}{\Delta\,c} \\ \Delta = \frac{4k^2\eta\,\omega}{\varrho g + 3\sigma k^2}, \quad c = \frac{\mathrm{d}\omega}{\mathrm{d}k} \end{gathered}`,
    symbols: [
      HALF,
      { tex: String.raw`\Delta`, key: "oilwave_Delta", unit: "1/m" },
      { tex: "c", key: "oilwave_c", unit: "m/s" },
      K,
      ETA,
      OMEGA,
      RHO,
      G,
      SIGMA,
    ],
  },
  film: FULL,
  swell: FULL,
});
