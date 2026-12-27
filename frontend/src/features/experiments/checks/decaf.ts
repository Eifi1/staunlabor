import { exhibitChecks } from "../check-types";
import cases from "./decaf.json";

const RHO = { tex: String.raw`\rho`, key: "decaf_rho", unit: "kg/m³" };
const P = { tex: "p", key: "decaf_p", unit: "bar" };
const T = { tex: "T", key: "decaf_T", unit: "°C" };
const K = { tex: "K", key: "decaf_K" };
const ETA = { tex: String.raw`\eta`, key: "decaf_eta" };

export const CHECKS = exhibitChecks(cases, {
  density: {
    tex: String.raw`\begin{gathered} \rho = 660.98\ \text{kg/m}^3 \\ T = 85\ ^\circ\text{C} \\ p = 250\ \text{bar} \end{gathered}`,
    symbols: [RHO, T, P],
  },
  load: {
    tex: String.raw`y = K\,x`,
    symbols: [{ tex: "y", key: "decaf_y", unit: "mg/kg" }, K, { tex: "x", key: "decaf_x", unit: "mg/kg" }],
  },
  counter: {
    tex: String.raw`G = \frac{1 - 0.03}{\eta\,K}`,
    symbols: [{ tex: "G", key: "decaf_G", unit: "kg/kg" }, ETA, K],
  },
  purity: {
    tex: String.raw`P = \frac{\Delta y}{\Delta y + \Delta z}`,
    symbols: [
      { tex: "P", key: "decaf_P" },
      { tex: String.raw`\Delta y`, key: "decaf_dy", unit: "mg/kg" },
      { tex: String.raw`\Delta z`, key: "decaf_dz", unit: "mg/kg" },
    ],
  },
  pressure: {
    tex: String.raw`\frac{K_{280}}{K_{190}} = \left(\frac{\rho_{280}}{\rho_{190}}\right)^{4.41}`,
    symbols: [
      { tex: "K_{280}, K_{190}", key: "decaf_K_p" },
      { tex: String.raw`\rho_{280}, \rho_{190}`, key: "decaf_rho_p", unit: "kg/m³" },
    ],
  },
  hours: {
    tex: String.raw`t = \int_{0.03}^{1} \frac{\mathrm{d}s}{\eta\,K\,q\,s}`,
    symbols: [
      { tex: "t", key: "decaf_t", unit: "h" },
      { tex: "s", key: "decaf_s" },
      ETA,
      K,
      { tex: "q", key: "decaf_q", unit: "1/h" },
    ],
  },
});
