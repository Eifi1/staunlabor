import { exhibitChecks } from "../check-types";
import cases from "./tides.json";

export const CHECKS = exhibitChecks(cases, {
  moon_pull: {
    tex: String.raw`a_t = \frac{2\,\Delta r\,G M}{R^3}, \quad \frac{a_t}{g}, \qquad \Delta r = 6.37\cdot 10^{6}\ \text{m}, \quad M = 7.34\cdot 10^{22}\ \text{kg}, \quad R = 3.84\cdot 10^{8}\ \text{m}`,
    symbols: [
      { tex: "a_t", key: "tides_at", unit: "m/s²" },
      { tex: String.raw`\Delta r`, key: "tides_dr", unit: "m" },
      { tex: "G", key: "tides_G", unit: "m³/(kg·s²)" },
      { tex: "M", key: "tides_M", unit: "kg" },
      { tex: "R", key: "tides_R", unit: "m" },
      { tex: "g", key: "tides_g", unit: "m/s²" },
    ],
  },
  bulge: {
    tex: String.raw`h = \frac{a^4\,m}{r^3\,M} = 35.8\ \text{cm}`,
    symbols: [
      { tex: "h", key: "tides_h", unit: "m" },
      { tex: "a", key: "tides_a", unit: "m" },
      { tex: "m", key: "tides_m", unit: "kg" },
      { tex: "r", key: "tides_r", unit: "m" },
      { tex: "M", key: "tides_Mearth", unit: "kg" },
    ],
  },
  sun_share: {
    tex: String.raw`n_\odot = \frac{m_\odot / s_\odot^{3}}{m_{\mathrm{M}} / s_{\mathrm{M}}^{3}}, \qquad m_\odot = 1.9884\cdot 10^{30}\ \text{kg}, \quad s_\odot = 149.598\cdot 10^{6}\ \text{km}, \quad m_{\mathrm{M}} = 7.346\cdot 10^{22}\ \text{kg}, \quad s_{\mathrm{M}} = 384\,400\ \text{km}`,
    symbols: [
      { tex: String.raw`n_\odot`, key: "tides_n" },
      { tex: String.raw`m_\odot, m_{\mathrm{M}}`, key: "tides_mMS", unit: "kg" },
      { tex: String.raw`s_\odot, s_{\mathrm{M}}`, key: "tides_sMS", unit: "km" },
    ],
  },
  closest: {
    tex: String.raw`R = \tfrac{3}{2}\,(h_M + h_S), \quad h \propto \frac{m}{d^3}, \qquad d_M = 356\,353\ \text{km}, \quad d_S = 147.10\cdot 10^{6}\ \text{km}`,
    symbols: [
      { tex: "R", key: "tides_Rrange", unit: "m" },
      { tex: "h_M, h_S", key: "tides_hMS", unit: "m" },
      { tex: "d_M, d_S", key: "tides_dMS", unit: "km" },
    ],
  },
  period: {
    tex: String.raw`T_{M_2} = \tfrac{1}{2}\,T_L, \qquad T_L = \left(\frac{1}{t_1} - \frac{1}{t_2}\right)^{-1}`,
    symbols: [
      { tex: "T_{M_2}", key: "tides_TM2", unit: "h" },
      { tex: "T_L", key: "tides_TL", unit: "h" },
      { tex: "t_1", key: "tides_t1", unit: "h" },
      { tex: "t_2", key: "tides_t2", unit: "h" },
    ],
  },
  fortnight: {
    tex: String.raw`T_{MS_f} = \tfrac{1}{2}\,T_{\mathrm{syn}}, \qquad T_{\mathrm{syn}} = \left(\frac{1}{T_m} - \frac{1}{T_y}\right)^{-1}`,
    symbols: [
      { tex: "T_{MS_f}", key: "tides_TMSf", unit: "d" },
      { tex: String.raw`T_{\mathrm{syn}}`, key: "tides_Tsyn", unit: "d" },
      { tex: "T_m", key: "tides_Tm", unit: "d" },
      { tex: "T_y", key: "tides_Ty", unit: "d" },
    ],
  },
});
