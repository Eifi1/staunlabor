import { exhibitChecks } from "../check-types";
import cases from "./electrons.json";

export const CHECKS = exhibitChecks(cases, {
  wave: {
    tex: String.raw`\lambda = \frac{h}{\sqrt{2m\,eU}} = 50\ \text{pm}, \qquad U = 600\ \text{V}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "electrons_lambda", unit: "pm" },
      { tex: "h", key: "electrons_h", unit: "J·s" },
      { tex: "m", key: "electrons_m", unit: "kg" },
      { tex: "e", key: "electrons_e", unit: "C" },
      { tex: "U", key: "electrons_U", unit: "V" },
    ],
  },
  stripe: {
    tex: String.raw`s = \frac{\lambda\,L}{d} = \frac{50\ \text{pm} \cdot 1\ \text{m}}{272\ \text{nm}}`,
    symbols: [
      { tex: "s", key: "electrons_s", unit: "mm" },
      { tex: String.raw`\lambda`, key: "electrons_lambda", unit: "pm" },
      { tex: "L", key: "electrons_L", unit: "m" },
      { tex: "d", key: "electrons_d", unit: "nm" },
    ],
  },
  mask: {
    tex: String.raw`n = \frac{b}{z} \cdot \frac{d}{\lambda} = \frac{2250\ \text{nm}}{240\ \text{µm}} \cdot \frac{272\ \text{nm}}{50\ \text{pm}} \approx 50`,
    symbols: [
      { tex: "n", key: "electrons_n" },
      { tex: "b", key: "electrons_b", unit: "nm" },
      { tex: "z", key: "electrons_z", unit: "µm" },
      { tex: "d", key: "electrons_d", unit: "nm" },
      { tex: String.raw`\lambda`, key: "electrons_lambda", unit: "pm" },
    ],
  },
  fast: {
    tex: String.raw`\lambda = \frac{h}{\sqrt{2m\,eU\left(1 + \dfrac{eU}{2mc^2}\right)}}, \qquad U = 50\ \text{kV}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "electrons_lambda", unit: "pm" },
      { tex: "h", key: "electrons_h", unit: "J·s" },
      { tex: "m", key: "electrons_m", unit: "kg" },
      { tex: "e", key: "electrons_e", unit: "C" },
      { tex: "U", key: "electrons_U", unit: "V" },
      { tex: "c", key: "electrons_c", unit: "m/s" },
    ],
  },
  biprism: {
    tex: String.raw`s = \frac{\lambda}{2\beta} = \frac{5.4\ \text{pm}}{8 \cdot 10^{-6}}`,
    symbols: [
      { tex: "s", key: "electrons_s", unit: "nm" },
      { tex: String.raw`\lambda`, key: "electrons_lambda", unit: "pm" },
      { tex: String.raw`2\beta`, key: "electrons_beta", unit: "rad" },
    ],
  },
  known: {
    tex: String.raw`V = \sqrt{1 - D^2} = \sqrt{1 - 0.6^2}`,
    symbols: [
      { tex: "V", key: "electrons_V" },
      { tex: "D", key: "electrons_D" },
    ],
  },
});
