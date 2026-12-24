import { exhibitChecks } from "../check-types";
import cases from "./coffee.json";

export const CHECKS = exhibitChecks(cases, {
  black: {
    tex: String.raw`T(t) = T_\text{env} + \left(T(0) - T_\text{env}\right) e^{-rt}, \qquad r = \frac{hA}{m\,c}`,
    symbols: [
      { tex: "T(t)", key: "coffee_T", unit: "°C" },
      { tex: String.raw`T_\text{env}`, key: "coffee_Tenv", unit: "°C" },
      { tex: "T(0)", key: "coffee_T0", unit: "°C" },
      { tex: "r", key: "coffee_r", unit: "1/s" },
      { tex: "t", key: "coffee_t", unit: "s" },
      { tex: "hA", key: "coffee_hA", unit: "W/K" },
      { tex: "m", key: "coffee_m", unit: "kg" },
      { tex: "c", key: "coffee_c", unit: "J/(kg·K)" },
    ],
  },
  mix: {
    tex: String.raw`T_m = \frac{m_1 c_1 T_1 + m_2 c_2 T_2}{m_1 c_1 + m_2 c_2}`,
    symbols: [
      { tex: "T_m", key: "coffee_Tm", unit: "°C" },
      { tex: "m_1, m_2", key: "coffee_m12", unit: "kg" },
      { tex: "c_1, c_2", key: "coffee_c12", unit: "J/(kg·K)" },
      { tex: "T_1, T_2", key: "coffee_T12", unit: "°C" },
    ],
  },
  now: {
    tex: String.raw`T(t) = T_R + \left(T_m - T_R\right) e^{-r_{KM} t}, \qquad r_{KM} = \frac{hA}{m_K c_K + m_M c_M}`,
    symbols: [
      { tex: "T(t)", key: "coffee_T", unit: "°C" },
      { tex: "T_R", key: "coffee_TR", unit: "°C" },
      { tex: "T_m", key: "coffee_Tm", unit: "°C" },
      { tex: "r_{KM}", key: "coffee_rKM", unit: "1/s" },
      { tex: "t", key: "coffee_t", unit: "s" },
      { tex: "hA", key: "coffee_hA", unit: "W/K" },
      { tex: "m_K, m_M", key: "coffee_mKM", unit: "kg" },
      { tex: "c_K, c_M", key: "coffee_cKM", unit: "J/(kg·K)" },
    ],
  },
  later: {
    tex: String.raw`T(t_1^-) = T_R + \left(T_K - T_R\right) e^{-r_K t_1}, \qquad T(t_1^+) = \frac{m_K c_K\,T(t_1^-) + m_M c_M\,T_M}{m_K c_K + m_M c_M}, \qquad r_K = \frac{hA}{m_K c_K}`,
    symbols: [
      { tex: "T", key: "coffee_T", unit: "°C" },
      { tex: "T_R", key: "coffee_TR", unit: "°C" },
      { tex: "T_K", key: "coffee_TK", unit: "°C" },
      { tex: "T_M", key: "coffee_TM", unit: "°C" },
      { tex: "t_1", key: "coffee_t1", unit: "s" },
      { tex: "r_K", key: "coffee_rK", unit: "1/s" },
      { tex: "hA", key: "coffee_hA", unit: "W/K" },
      { tex: "m_K, m_M", key: "coffee_mKM", unit: "kg" },
      { tex: "c_K, c_M", key: "coffee_cKM", unit: "J/(kg·K)" },
    ],
  },
  room: {
    tex: String.raw`\Delta T = \frac{m_K c_K\,(T_K - T_R)}{m_K c_K + m_M c_M}\left(e^{-r_{KM} t} - e^{-r_K t}\right) \quad (T_M = T_R)`,
    symbols: [
      { tex: String.raw`\Delta T`, key: "coffee_dT", unit: "K" },
      { tex: "T_K", key: "coffee_TK", unit: "°C" },
      { tex: "T_R", key: "coffee_TR", unit: "°C" },
      { tex: "T_M", key: "coffee_TM", unit: "°C" },
      { tex: "r_K", key: "coffee_rK", unit: "1/s" },
      { tex: "r_{KM}", key: "coffee_rKM", unit: "1/s" },
      { tex: "t", key: "coffee_t", unit: "s" },
      { tex: "m_K, m_M", key: "coffee_mKM", unit: "kg" },
      { tex: "c_K, c_M", key: "coffee_cKM", unit: "J/(kg·K)" },
    ],
  },
  turn: {
    tex: String.raw`e^{-\ln 2\; t/t_{1/2}} = e^{-r_{KM} t} - \frac{m_K c_K\,(T_K - T_R)\left(e^{-r_{KM} t} - e^{-r_K t}\right)}{m_M c_M\,(T_R - T_M)}`,
    symbols: [
      { tex: "t_{1/2}", key: "coffee_half", unit: "s" },
      { tex: "t", key: "coffee_t", unit: "s" },
      { tex: "r_K", key: "coffee_rK", unit: "1/s" },
      { tex: "r_{KM}", key: "coffee_rKM", unit: "1/s" },
      { tex: "T_K", key: "coffee_TK", unit: "°C" },
      { tex: "T_R", key: "coffee_TR", unit: "°C" },
      { tex: "T_M", key: "coffee_TM", unit: "°C" },
      { tex: "m_K, m_M", key: "coffee_mKM", unit: "kg" },
      { tex: "c_K, c_M", key: "coffee_cKM", unit: "J/(kg·K)" },
    ],
  },
});
