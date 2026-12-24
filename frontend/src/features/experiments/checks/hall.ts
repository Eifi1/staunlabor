import { exhibitChecks } from "../check-types";
import cases from "./hall.json";

export const CHECKS = exhibitChecks(cases, {
  copper_foil: {
    tex: String.raw`U = R\,\frac{I\,B}{d}`,
    symbols: [
      { tex: "U", key: "hall_U", unit: "V" },
      { tex: "R", key: "hall_R", unit: "m³/C" },
      { tex: "I", key: "hall_I", unit: "A" },
      { tex: "B", key: "hall_B", unit: "T" },
      { tex: "d", key: "hall_d", unit: "m" },
    ],
  },
  zinc_foil: {
    tex: String.raw`U = R\,\frac{I\,B}{d}`,
    symbols: [
      { tex: "U", key: "hall_U", unit: "V" },
      { tex: "R", key: "hall_R", unit: "m³/C" },
      { tex: "I", key: "hall_I", unit: "A" },
      { tex: "B", key: "hall_B", unit: "T" },
      { tex: "d", key: "hall_d", unit: "m" },
    ],
  },
  copper_carriers: {
    tex: String.raw`n = \frac{1}{|R|\,e}`,
    symbols: [
      { tex: "n", key: "hall_n", unit: "1/m³" },
      { tex: "R", key: "hall_R", unit: "m³/C" },
      { tex: "e", key: "hall_e", unit: "C" },
    ],
  },
  n_volts: {
    tex: String.raw`U = -0.144\,\frac{\mathrm{V}}{\mathrm{T}} \cdot B`,
    symbols: [
      { tex: "U", key: "hall_U", unit: "V" },
      { tex: "B", key: "hall_B", unit: "T" },
    ],
  },
  p_holes: {
    tex: String.raw`n = \frac{1}{R\,e}`,
    symbols: [
      { tex: "n", key: "hall_n", unit: "1/m³" },
      { tex: "R", key: "hall_R", unit: "m³/C" },
      { tex: "e", key: "hall_e", unit: "C" },
    ],
  },
  p_drift: {
    tex: String.raw`v = \mu\,\frac{I\,R_0}{l}`,
    symbols: [
      { tex: "v", key: "hall_v", unit: "m/s" },
      { tex: String.raw`\mu`, key: "hall_mu", unit: "m²/(V·s)" },
      { tex: "I", key: "hall_I", unit: "A" },
      { tex: "R_0", key: "hall_R0", unit: "Ω" },
      { tex: "l", key: "hall_l", unit: "m" },
    ],
  },
});
