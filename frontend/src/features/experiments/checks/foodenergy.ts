import { exhibitChecks } from "../check-types";
import cases from "./foodenergy.json";

export const CHECKS = exhibitChecks(cases, {
  label: {
    tex: String.raw`E = 17\,m_P + 37\,m_F + 17\,m_K`,
    symbols: [
      { tex: "E", key: "foodenergy_E", unit: "kJ" },
      { tex: "m_P", key: "foodenergy_mP", unit: "g" },
      { tex: "m_F", key: "foodenergy_mF", unit: "g" },
      { tex: "m_K", key: "foodenergy_mK", unit: "g" },
    ],
  },
  car: {
    tex: String.raw`h = \frac{E}{m\,g}`,
    symbols: [
      { tex: "h", key: "foodenergy_h", unit: "m" },
      { tex: "E", key: "foodenergy_E", unit: "J" },
      { tex: "m", key: "foodenergy_m", unit: "kg" },
      { tex: "g", key: "foodenergy_g", unit: "m/s²" },
    ],
  },
  muscle: {
    tex: String.raw`\frac{E - \eta\,E}{\eta\,E} = \frac{1 - \eta}{\eta} = 3`,
    symbols: [
      { tex: "E", key: "foodenergy_E", unit: "kJ" },
      { tex: String.raw`\eta`, key: "foodenergy_eta" },
    ],
  },
  bomb: {
    tex: String.raw`\Delta T = \frac{q}{c\,m_W}`,
    symbols: [
      { tex: String.raw`\Delta T`, key: "foodenergy_dT", unit: "°C" },
      { tex: "q", key: "foodenergy_q", unit: "kJ" },
      { tex: "c", key: "foodenergy_c", unit: "kJ/(kg·°C)" },
      { tex: "m_W", key: "foodenergy_mW", unit: "kg" },
    ],
  },
  rest: {
    tex: String.raw`t = \frac{E}{P_R}`,
    symbols: [
      { tex: "t", key: "foodenergy_t", unit: "s" },
      { tex: "E", key: "foodenergy_E", unit: "J" },
      { tex: "P_R", key: "foodenergy_PR", unit: "W" },
    ],
  },
  bath: {
    tex: String.raw`\Delta T = \frac{E}{c\,m_B}`,
    symbols: [
      { tex: String.raw`\Delta T`, key: "foodenergy_dT", unit: "°C" },
      { tex: "E", key: "foodenergy_E", unit: "kJ" },
      { tex: "c", key: "foodenergy_c", unit: "kJ/(kg·°C)" },
      { tex: "m_B", key: "foodenergy_mB", unit: "kg" },
    ],
  },
});
