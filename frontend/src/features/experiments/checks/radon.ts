import { exhibitChecks } from "../check-types";
import cases from "./radon.json";

export const CHECKS = exhibitChecks(cases, {
  house: {
    tex: String.raw`C = \frac{S}{v} = \frac{56}{1} = 56\,\mathrm{Bq/m^3}`,
    symbols: [
      { tex: "C", key: "radon_C", unit: "Bq/m³" },
      { tex: "S", key: "radon_S", unit: "Bq/(m³·h)" },
      { tex: "v", key: "radon_v", unit: "1/h" },
    ],
  },
  finland: {
    tex: String.raw`C = \frac{S}{v} = \frac{90}{0.5} = 180\,\mathrm{Bq/m^3}`,
    symbols: [
      { tex: "C", key: "radon_C", unit: "Bq/m³" },
      { tex: "S", key: "radon_S", unit: "Bq/(m³·h)" },
      { tex: "v", key: "radon_v", unit: "1/h" },
    ],
  },
  basement: {
    tex: String.raw`C_\mathrm{m} \approx 330\,\mathrm{Bq/m^3}`,
    symbols: [{ tex: String.raw`C_\mathrm{m}`, key: "radon_Cm", unit: "Bq/m³" }],
  },
  half_life: {
    tex: String.raw`C = C_0 \cdot 2^{-t/T} = 5\,\mathrm{Bq/m^3}`,
    symbols: [
      { tex: "C", key: "radon_C", unit: "Bq/m³" },
      { tex: "C_0", key: "radon_C0", unit: "Bq/m³" },
      { tex: "t", key: "radon_t", unit: "d" },
      { tex: "T", key: "radon_T", unit: "d" },
    ],
  },
  month: {
    tex: String.raw`\begin{gathered} C = \frac{S}{\lambda - \lambda_\mathrm{Ra}} \left(\mathrm{e}^{-\lambda_\mathrm{Ra} t} - \mathrm{e}^{-\lambda t}\right) \\ {} + C_0\,\mathrm{e}^{-\lambda t} = 6062.8\,\mathrm{Bq/m^3} \end{gathered}`,
    symbols: [
      { tex: "C", key: "radon_C", unit: "Bq/m³" },
      { tex: "S", key: "radon_Si", unit: "Bq/(m³·h)" },
      { tex: String.raw`\lambda`, key: "radon_l", unit: "1/h" },
      { tex: String.raw`\lambda_\mathrm{Ra}`, key: "radon_lRa", unit: "1/h" },
      { tex: "C_0", key: "radon_C0", unit: "Bq/m³" },
      { tex: "t", key: "radon_t", unit: "h" },
    ],
  },
  chain: {
    tex: String.raw`\begin{gathered} A = \lambda_3 \lambda_4 \lambda_5 \Biggl( \\ S \sum_{i=1}^{5} \frac{\mathrm{e}^{-\lambda_i t}}{\prod_{j \ne i} (\lambda_j - \lambda_i)} \\ {} + C_0 \sum_{i=2}^{5} \frac{\mathrm{e}^{-\lambda_i t}}{\prod_{j \ge 2,\, j \ne i} (\lambda_j - \lambda_i)} \Biggr) \\ {} = 92.9\,\mathrm{Bq/m^3} \end{gathered}`,
    symbols: [
      { tex: "A", key: "radon_A5", unit: "Bq/m³" },
      { tex: "S", key: "radon_Si", unit: "Bq/(m³·h)" },
      { tex: String.raw`\lambda_1, \ldots, \lambda_5`, key: "radon_li", unit: "1/h" },
      { tex: "C_0", key: "radon_C0", unit: "Bq/m³" },
      { tex: "t", key: "radon_t", unit: "h" },
    ],
  },
});
