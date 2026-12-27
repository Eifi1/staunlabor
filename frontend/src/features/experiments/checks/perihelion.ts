import { exhibitChecks } from "../check-types";
import cases from "./perihelion.json";

/** The turning by a planet's pull, as the model has it; the three planets' cases share it. */
const TURNING = {
  tex: String.raw`\begin{aligned} \Delta &= \frac1e \oint \Big[{-P}\cos\nu \\ &\quad + Q\left(1 + \frac rp\right)\sin\nu \Big]\, d\nu \end{aligned}`,
  symbols: [
    { tex: String.raw`\Delta`, key: "perihelion_delta", unit: "rad" },
    { tex: "P", key: "perihelion_P" },
    { tex: "Q", key: "perihelion_Q" },
    { tex: String.raw`\nu`, key: "perihelion_nu", unit: "rad" },
    { tex: "r", key: "perihelion_r", unit: "m" },
    { tex: "p", key: "perihelion_p", unit: "m" },
    { tex: "e", key: "perihelion_e" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  venus: TURNING,
  jupiter: TURNING,
  planets: {
    tex: String.raw`\dot\varpi_\mathrm{P} = \dot\varpi_1 + \dot\varpi_2 + \dots + \dot\varpi_7`,
    symbols: [
      { tex: String.raw`\dot\varpi_\mathrm{P}`, key: "perihelion_all", unit: "″/100 a" },
      { tex: String.raw`\dot\varpi_1, \dot\varpi_2`, key: "perihelion_one", unit: "″/100 a" },
    ],
  },
  einstein: {
    tex: String.raw`\Delta_\mathrm{E} = \frac{6\pi\,GM}{c^2\,a\,(1 - e^2)}`,
    symbols: [
      { tex: String.raw`\Delta_\mathrm{E}`, key: "perihelion_deltaE", unit: "rad" },
      { tex: "GM", key: "perihelion_GM", unit: "m³/s²" },
      { tex: "c", key: "perihelion_c", unit: "m/s" },
      { tex: "a", key: "perihelion_a", unit: "m" },
      { tex: "e", key: "perihelion_e" },
    ],
  },
  total: {
    tex: String.raw`\dot\varpi = \dot\varpi_\mathrm{P} + \dot\varpi_\mathrm{E}`,
    symbols: [
      { tex: String.raw`\dot\varpi`, key: "perihelion_rate", unit: "″/100 a" },
      { tex: String.raw`\dot\varpi_\mathrm{P}`, key: "perihelion_all", unit: "″/100 a" },
      { tex: String.raw`\dot\varpi_\mathrm{E}`, key: "perihelion_rateE", unit: "″/100 a" },
    ],
  },
  lap: {
    tex: String.raw`\frac{d^2u}{d\varphi^2} + u = \frac1p + \frac{3\,GM}{c^2}\,u^2`,
    symbols: [
      { tex: "u", key: "perihelion_u", unit: "1/m" },
      { tex: String.raw`\varphi`, key: "perihelion_phi", unit: "rad" },
      { tex: "p", key: "perihelion_p", unit: "m" },
      { tex: "GM", key: "perihelion_GM", unit: "m³/s²" },
      { tex: "c", key: "perihelion_c", unit: "m/s" },
    ],
  },
});
