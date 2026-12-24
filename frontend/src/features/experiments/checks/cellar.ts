import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./cellar.json";

/** The depth over which the year's (or the day's) swing falls to 1/e. */
const CELLAR_SKIN: CheckSymbol[] = [
  { tex: "d", key: "cellar_d", unit: "m" },
  { tex: String.raw`\kappa`, key: "cellar_kappa", unit: "m²/s" },
  { tex: "P", key: "cellar_P", unit: "s" },
];

export const CHECKS = exhibitChecks(cases, {
  late: {
    tex: String.raw`\Delta t = \frac{P}{2\pi}\cdot\frac{z_2 - z_1}{d}, \quad d = \sqrt{\frac{\kappa P}{\pi}}, \qquad z_1 = 0.97\ \text{m}, \quad z_2 = 7.80\ \text{m}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "cellar_dt", unit: "s" },
      { tex: "z_1, z_2", key: "cellar_z12", unit: "m" },
      ...CELLAR_SKIN,
    ],
  },
  middle: {
    tex: String.raw`A_2 = A_1\,e^{-(z_2 - z_1)/d}, \quad d = \sqrt{\frac{\kappa P}{\pi}}, \qquad z_1 = 0.97\ \text{m}, \quad z_2 = 3.90\ \text{m}`,
    symbols: [
      { tex: "A_1, A_2", key: "cellar_A12", unit: "K" },
      { tex: "z_1, z_2", key: "cellar_z12", unit: "m" },
      ...CELLAR_SKIN,
    ],
  },
  japan: {
    tex: String.raw`\Delta t = \frac{P}{2\pi}\cdot\frac{z}{d}, \quad d = \sqrt{\frac{\kappa P}{\pi}}, \qquad z = 5\ \text{m}, \quad \kappa = 2.7 \cdot 10^{-7}\ \text{m}^2/\text{s}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "cellar_dt", unit: "s" },
      { tex: "z", key: "cellar_z", unit: "m" },
      ...CELLAR_SKIN,
    ],
  },
  year_reach: {
    tex: String.raw`z_{1\,\%} = d\,\ln 100, \quad d = \sqrt{\frac{\kappa P}{\pi}}, \qquad \kappa = 10^{-6}\ \text{m}^2/\text{s}, \quad P = 365.25\ \text{d}`,
    symbols: [{ tex: String.raw`z_{1\,\%}`, key: "cellar_z1", unit: "m" }, ...CELLAR_SKIN],
  },
  day_reach: {
    tex: String.raw`z_{1\,\%} = d\,\ln 100, \quad d = \sqrt{\frac{\kappa P}{\pi}}, \qquad \kappa = 10^{-6}\ \text{m}^2/\text{s}, \quad P = 1\ \text{d}`,
    symbols: [{ tex: String.raw`z_{1\,\%}`, key: "cellar_z1", unit: "m" }, ...CELLAR_SKIN],
  },
  frost: {
    tex: String.raw`T_m - A\,e^{-z_0/d} = 0 \;\Rightarrow\; z_0 = d\,\ln\frac{A}{T_m}, \qquad T_m = 4\,^\circ\text{C}, \quad A = 9\ \text{K}`,
    symbols: [
      { tex: "z_0", key: "cellar_z0", unit: "m" },
      { tex: "T_m", key: "cellar_Tm", unit: "°C" },
      { tex: "A", key: "cellar_A", unit: "K" },
      ...CELLAR_SKIN,
    ],
  },
});
