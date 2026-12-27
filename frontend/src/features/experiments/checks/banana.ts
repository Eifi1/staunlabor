import { exhibitChecks } from "../check-types";
import cases from "./banana.json";

const E0 = { tex: "E_0", key: "banana_E0", unit: "Bq" };
const TAU = { tex: String.raw`\tau`, key: "banana_tau", unit: "h" };

export const CHECKS = exhibitChecks(cases, {
  potassium40: {
    tex: String.raw`\begin{gathered} A_s = \frac{\ln 2}{T}\,\frac{N_A}{M_{40}} \\ T = 1.2522 \cdot 10^9\ \text{a} \\ M_{40} = 39.964\ \text{g/mol} \end{gathered}`,
    symbols: [
      { tex: "A_s", key: "banana_As", unit: "Bq/kg" },
      { tex: "T", key: "banana_T", unit: "a" },
      { tex: "N_A", key: "banana_NA", unit: "1/mol" },
      { tex: "M_{40}", key: "banana_M40", unit: "g/mol" },
    ],
  },
  half_gram: {
    tex: String.raw`\begin{gathered} A = 31\ \tfrac{\text{Bq}}{\text{g}} \cdot m \\ m = 0.5\ \text{g} \end{gathered}`,
    symbols: [
      { tex: "A", key: "banana_A", unit: "Bq" },
      { tex: "m", key: "banana_m", unit: "g" },
    ],
  },
  person: {
    tex: String.raw`A_K = 3850\ \text{Bq}`,
    symbols: [{ tex: "A_K", key: "banana_AK", unit: "Bq" }],
  },
  own_year: {
    tex: String.raw`\begin{gathered} H = h\,\frac{A_K}{K} \\ h = 3\ \tfrac{\text{µSv kg}}{\text{a Bq}} \\ \tfrac{A_K}{K} = 55\ \tfrac{\text{Bq}}{\text{kg}} \end{gathered}`,
    symbols: [
      { tex: "H", key: "banana_H", unit: "µSv" },
      { tex: "h", key: "banana_h", unit: "µSv·kg/(a·Bq)" },
      { tex: "A_K", key: "banana_AK", unit: "Bq" },
      { tex: "K", key: "banana_K", unit: "kg" },
    ],
  },
  thirty_days: {
    tex: String.raw`\begin{gathered} \frac{D}{E_0} = \frac{h}{K}\,\frac{\tau}{\ln 2} \\ \tau = 720\ \text{h} \end{gathered}`,
    symbols: [
      { tex: "D", key: "banana_D", unit: "nSv" },
      E0,
      { tex: "h", key: "banana_h", unit: "µSv·kg/(a·Bq)" },
      { tex: "K", key: "banana_K", unit: "kg" },
      TAU,
    ],
  },
  hours: {
    tex: String.raw`\begin{gathered} t^* = \frac{m}{m_K}\,\frac{\tau}{\ln 2} \\ m = 0.42244\ \text{g} \\ m_K = 126\ \text{g}, \quad \tau = 5\ \text{h} \end{gathered}`,
    symbols: [
      { tex: "t^*", key: "banana_tstar", unit: "s" },
      { tex: "m", key: "banana_m", unit: "g" },
      { tex: "m_K", key: "banana_mK", unit: "g" },
      TAU,
    ],
  },
});
