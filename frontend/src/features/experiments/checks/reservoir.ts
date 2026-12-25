import { exhibitChecks } from "../check-types";
import cases from "./reservoir.json";

export const CHECKS = exhibitChecks(cases, {
  nant: {
    tex: String.raw`E = \eta\,\rho\,g\,V H`,
    symbols: [
      { tex: "E", key: "reservoir_E", unit: "J" },
      { tex: String.raw`\eta`, key: "reservoir_eta" },
      { tex: String.raw`\rho`, key: "reservoir_rho", unit: "kg/m³" },
      { tex: "g", key: "reservoir_g", unit: "m/s²" },
      { tex: "V", key: "reservoir_V", unit: "m³" },
      { tex: "H", key: "reservoir_H", unit: "m" },
    ],
  },
  cycle: {
    tex: String.raw`\frac{E_\text{out}}{E_\text{in}} = \eta^2\,\frac{H - h_\downarrow}{H + h_\uparrow} \approx 0.9^2`,
    symbols: [
      { tex: String.raw`E_\text{out}`, key: "reservoir_Eout", unit: "J" },
      { tex: String.raw`E_\text{in}`, key: "reservoir_Ein", unit: "J" },
      { tex: String.raw`\eta`, key: "reservoir_eta" },
      { tex: "H", key: "reservoir_H", unit: "m" },
      { tex: String.raw`h_\downarrow, h_\uparrow`, key: "reservoir_hh", unit: "m" },
    ],
  },
  town: {
    tex: String.raw`E = \frac{100\,000 \cdot 4500\ \text{kWh}}{365}`,
    symbols: [{ tex: "E", key: "reservoir_Etown", unit: "kWh" }],
  },
  friction: {
    tex: String.raw`h = f\,\frac{8}{\pi^2 g}\,\frac{Q^2}{D^5}\,L, \qquad \frac{1}{\sqrt f} = -2 \log_{10} \frac{\varepsilon}{3.7\,D}`,
    symbols: [
      { tex: "h", key: "reservoir_h", unit: "m" },
      { tex: "f", key: "reservoir_f" },
      { tex: "g", key: "reservoir_g", unit: "m/s²" },
      { tex: "Q", key: "reservoir_Q", unit: "m³/s" },
      { tex: "D", key: "reservoir_D", unit: "m" },
      { tex: "L", key: "reservoir_L", unit: "m" },
      { tex: String.raw`\varepsilon`, key: "reservoir_eps", unit: "m" },
    ],
  },
  most: {
    tex: String.raw`P = \eta\,\rho\,g\,Q\,\tfrac{2}{3} H, \qquad k\,Q^2 = \tfrac{1}{3} H`,
    symbols: [
      { tex: "P", key: "reservoir_P", unit: "W" },
      { tex: String.raw`\eta`, key: "reservoir_eta" },
      { tex: String.raw`\rho`, key: "reservoir_rho", unit: "kg/m³" },
      { tex: "g", key: "reservoir_g", unit: "m/s²" },
      { tex: "Q", key: "reservoir_Q", unit: "m³/s" },
      { tex: "H", key: "reservoir_H", unit: "m" },
      { tex: "k", key: "reservoir_k", unit: "s²/m⁵" },
    ],
  },
  night: {
    tex: String.raw`E = \int \max\bigl(0,\, \bar P - P(t)\bigr)\,\mathrm{d}t`,
    symbols: [
      { tex: "E", key: "reservoir_Enight", unit: "J" },
      { tex: String.raw`\bar P`, key: "reservoir_Pmean", unit: "W" },
      { tex: "P(t)", key: "reservoir_Pt", unit: "W" },
      { tex: "t", key: "reservoir_t", unit: "s" },
    ],
  },
});
