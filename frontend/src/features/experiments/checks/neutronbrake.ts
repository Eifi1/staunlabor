import { exhibitChecks } from "../check-types";
import cases from "./neutronbrake.json";

const COUNT = {
  tex: String.raw`\begin{aligned} N &= \frac{1}{\xi}\,\ln\frac{E_0}{E_1} \\ \xi &= 1 - \frac{(A-1)^2}{2A} \\ &\quad \cdot \ln\frac{A+1}{A-1} \end{aligned}`,
  symbols: [
    { tex: "N", key: "neutronbrake_N" },
    { tex: String.raw`\xi`, key: "neutronbrake_xi" },
    { tex: "E_0, E_1", key: "neutronbrake_ends", unit: "eV" },
    { tex: "A", key: "neutronbrake_A" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  kick: {
    tex: String.raw`\left|\frac{v'}{v}\right| = \frac{A-1}{A+1} = \frac{206}{208}`,
    symbols: [
      { tex: "v, v'", key: "neutronbrake_v", unit: "km/s" },
      { tex: "A", key: "neutronbrake_A" },
    ],
  },
  half: {
    tex: String.raw`\overline{\Delta E} = \frac{E}{2}`,
    symbols: [
      { tex: String.raw`\overline{\Delta E}`, key: "neutronbrake_loss", unit: "eV" },
      { tex: "E", key: "neutronbrake_E", unit: "eV" },
    ],
  },
  hydrogen: {
    tex: String.raw`N = \frac{1}{\xi}\,\ln\frac{E_0}{E_1}, \quad \xi = 1`,
    symbols: COUNT.symbols.slice(0, 3),
  },
  carbon: COUNT,
  slow: {
    tex: String.raw`v = \sqrt{\frac{2E}{m}}`,
    symbols: [
      { tex: "v", key: "neutronbrake_speed", unit: "m/s" },
      { tex: "E", key: "neutronbrake_joule", unit: "J" },
      { tex: "m", key: "neutronbrake_m", unit: "kg" },
    ],
  },
  mean: {
    tex: String.raw`\overline{N} = 1 + \ln\frac{E_0}{E_1}`,
    symbols: [
      { tex: String.raw`\overline{N}`, key: "neutronbrake_mean" },
      { tex: "E_0, E_1", key: "neutronbrake_ends", unit: "eV" },
    ],
  },
});
