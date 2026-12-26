import { exhibitChecks } from "../check-types";
import cases from "./hibernate.json";

const CONDUCTANCE = { tex: "C", key: "hibernate_C", unit: "ml/(kg·h·K)" };
const BURROW = { tex: "T_B", key: "hibernate_TB", unit: "°C" };
const COLDEST = { tex: "T_S", key: "hibernate_TS", unit: "°C" };
const WARM = { tex: "T_W", key: "hibernate_TW", unit: "°C" };
const LEAST = { tex: "V", key: "hibernate_V", unit: "ml/(kg·h)" };
const OXYGEN = { tex: "O", key: "hibernate_O", unit: "ml/kg" };
const AUTUMN = { tex: "m_0", key: "hibernate_m0", unit: "g" };
const WAKING = { tex: "W", key: "hibernate_W" };
const ASLEEP = { tex: "S", key: "hibernate_S" };

export const CHECKS = exhibitChecks(cases, {
  body: {
    tex: String.raw`T_S = T_B + \frac{V}{C}`,
    symbols: [COLDEST, BURROW, LEAST, CONDUCTANCE],
  },
  share: {
    tex: String.raw`a = \frac{W}{W + S}`,
    symbols: [{ tex: "a", key: "hibernate_a" }, WAKING, ASLEEP],
  },
  saving: {
    tex: String.raw`e = 1 - \frac{W + S}{G}`,
    symbols: [{ tex: "e", key: "hibernate_e" }, WAKING, ASLEEP, { tex: "G", key: "hibernate_G" }],
  },
  cold: {
    tex: String.raw`g = \frac{24\,m_0}{O}\,\bigl(V + C\,(5 - T_B)\bigr)`,
    symbols: [{ tex: "g", key: "hibernate_g", unit: "g" }, AUTUMN, OXYGEN, LEAST, CONDUCTANCE, BURROW],
  },
  cooling: {
    tex: String.raw`\begin{aligned} T &= T_S + (T_W - T_S)\,e^{-t/\tau} \\ \tau &= \frac{c\,O}{C\,H} \end{aligned}`,
    symbols: [
      { tex: "T", key: "hibernate_T", unit: "°C" },
      COLDEST,
      WARM,
      { tex: "t", key: "hibernate_t", unit: "h" },
      { tex: String.raw`\tau`, key: "hibernate_tau", unit: "h" },
      { tex: "c", key: "hibernate_c", unit: "kJ/(kg·K)" },
      OXYGEN,
      CONDUCTANCE,
      { tex: "H", key: "hibernate_H", unit: "kJ/kg" },
    ],
  },
  awake: {
    tex: String.raw`\begin{gathered} n = \frac{O}{24\,C\,(T_W - T_B)} \\ {} \cdot \ln\frac{m_0}{m_0 - F} \end{gathered}`,
    symbols: [
      { tex: "n", key: "hibernate_n", unit: "d" },
      OXYGEN,
      CONDUCTANCE,
      WARM,
      BURROW,
      AUTUMN,
      { tex: "F", key: "hibernate_F", unit: "g" },
    ],
  },
});
