import { exhibitChecks } from "../check-types";
import cases from "./helium.json";

export const CHECKS = exhibitChecks(cases, {
  warmer: {
    tex: String.raw`\begin{aligned} \sigma &= 10^{-4}\,\frac{\rho_s}{\rho}\,h'^{-1/4} \\ h' &= 7.23 + 1.5\ \text{cm}, \quad \frac{\rho_s}{\rho} = 0.807 \end{aligned}`,
    symbols: [
      { tex: String.raw`\sigma`, key: "helium_sigma", unit: "cm³/(s·cm)" },
      { tex: String.raw`\rho_s/\rho`, key: "helium_share" },
      { tex: "h'", key: "helium_over", unit: "cm" },
    ],
  },
  colder: {
    tex: String.raw`\begin{aligned} \sigma &= 10^{-4}\,\frac{\rho_s}{\rho}\,h'^{-1/4} \\ h' &= 6.89 + 1.5\ \text{cm}, \quad \frac{\rho_s}{\rho} = 0.959 \end{aligned}`,
    symbols: [
      { tex: String.raw`\sigma`, key: "helium_sigma", unit: "cm³/(s·cm)" },
      { tex: String.raw`\rho_s/\rho`, key: "helium_share" },
      { tex: "h'", key: "helium_over", unit: "cm" },
    ],
  },
  daunt: {
    tex: String.raw`\sigma = 7.5 \cdot 10^{-5} \cdot 3600`,
    symbols: [{ tex: String.raw`\sigma`, key: "helium_sigma", unit: "cm³/(h·cm)" }],
  },
  speed: {
    tex: String.raw`v = \frac{\sigma}{(\rho_s/\rho)\,d} = \frac{10^{-4}\,h'^{-1/4}}{k\,h'^{-1/3}}`,
    symbols: [
      { tex: "v", key: "helium_v", unit: "cm/s" },
      { tex: String.raw`\sigma`, key: "helium_sigma", unit: "cm³/(s·cm)" },
      { tex: String.raw`\rho_s/\rho`, key: "helium_share" },
      { tex: "d", key: "helium_d", unit: "cm" },
      { tex: "h'", key: "helium_over", unit: "cm" },
      { tex: "k", key: "helium_k", unit: "cm⁴ᐟ³" },
    ],
  },
  empty: {
    tex: String.raw`T = \int \frac{D}{4\,\sigma}\,\mathrm{d}h`,
    symbols: [
      { tex: "T", key: "helium_T", unit: "s" },
      { tex: "D", key: "helium_D", unit: "cm" },
      { tex: String.raw`\sigma`, key: "helium_sigma", unit: "cm³/(s·cm)" },
      { tex: "h", key: "helium_h", unit: "cm" },
    ],
  },
  friction: {
    tex: String.raw`T = \int \frac{D}{4\,\sigma}\,\mathrm{d}h, \qquad \sigma = \frac{\rho\,g\,d^3}{3\,\eta}`,
    symbols: [
      { tex: "T", key: "helium_T", unit: "s" },
      { tex: "D", key: "helium_D", unit: "m" },
      { tex: String.raw`\sigma`, key: "helium_sigma", unit: "m³/(s·m)" },
      { tex: "h", key: "helium_h", unit: "m" },
      { tex: String.raw`\rho`, key: "helium_rho", unit: "kg/m³" },
      { tex: "g", key: "helium_g", unit: "m/s²" },
      { tex: "d", key: "helium_d", unit: "m" },
      { tex: String.raw`\eta`, key: "helium_eta", unit: "Pa·s" },
    ],
  },
});
