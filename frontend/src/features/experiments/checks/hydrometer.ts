import { exhibitChecks } from "../check-types";
import cases from "./hydrometer.json";

const DENSITY = { tex: String.raw`\rho`, key: "hydrometer_rho", unit: "g/cm³" };
const WATER = { tex: String.raw`\rho_\text{W}`, key: "hydrometer_rhoW", unit: "g/cm³" };
const SUGAR = { tex: "s", key: "hydrometer_s", unit: "g/L" };
const MASS = { tex: "m", key: "hydrometer_m", unit: "g" };
const STEM = { tex: "d", key: "hydrometer_d", unit: "cm" };

export const CHECKS = exhibitChecks(cases, {
  table: {
    tex: String.raw`\begin{gathered} \rho = \rho_1 + (\rho_2 - \rho_1) \\ \cdot\,\frac{s - s_1}{s_2 - s_1} \end{gathered}`,
    symbols: [
      DENSITY,
      { tex: String.raw`\rho_1,\,\rho_2`, key: "hydrometer_rho12", unit: "g/cm³" },
      SUGAR,
      { tex: String.raw`s_1,\,s_2`, key: "hydrometer_s12", unit: "g/L" },
    ],
  },
  swiss: {
    tex: String.raw`n = 1000\left(\frac{\rho}{\rho_\text{W}} - 1\right)`,
    symbols: [{ tex: "n", key: "hydrometer_n", unit: "°Oe" }, DENSITY, WATER],
  },
  alcohol: {
    tex: String.raw`\begin{gathered} a = a_1 + (a_2 - a_1) \\ \cdot\,\frac{s - s_1}{s_2 - s_1} \end{gathered}`,
    symbols: [
      { tex: "a", key: "hydrometer_a", unit: "% vol" },
      { tex: String.raw`a_1,\,a_2`, key: "hydrometer_a12", unit: "% vol" },
      SUGAR,
      { tex: String.raw`s_1,\,s_2`, key: "hydrometer_s12", unit: "g/L" },
    ],
  },
  warm: {
    tex: String.raw`c = \rho_{20} - \rho_t`,
    symbols: [
      { tex: "c", key: "hydrometer_c", unit: "g/L" },
      { tex: String.raw`\rho_{20}`, key: "hydrometer_rho20", unit: "g/L" },
      { tex: String.raw`\rho_t`, key: "hydrometer_rhot", unit: "g/L" },
    ],
  },
  rise: {
    tex: String.raw`h = \frac{4\,m}{\pi\,d^2}\left(\frac{1}{\rho_\text{W}} - \frac{1}{\rho}\right)`,
    symbols: [{ tex: "h", key: "hydrometer_h", unit: "cm" }, MASS, STEM, WATER, DENSITY],
  },
  thin: {
    tex: String.raw`b = \frac{4\,m\,\rho_\text{W}}{1000\,\pi\,d^2\,\rho^2}`,
    symbols: [{ tex: "b", key: "hydrometer_b", unit: "cm" }, MASS, WATER, STEM, DENSITY],
  },
});
