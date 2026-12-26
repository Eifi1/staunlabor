import { exhibitChecks } from "../check-types";
import cases from "./flamefridge.json";

const HOT = { tex: "T_g", key: "flamefridge_Tg", unit: "K" };
const ROOM = { tex: "T_o", key: "flamefridge_To", unit: "K" };
const COLD = { tex: "T_e", key: "flamefridge_Te", unit: "K" };
const FLAME = { tex: String.raw`\dot Q_g`, key: "flamefridge_Qg", unit: "W" };
const DRAWN = { tex: String.raw`\dot Q_e`, key: "flamefridge_Qe", unit: "W" };
const RATIO = { tex: String.raw`\zeta`, key: "flamefridge_zeta" };
const SHARE = { tex: "g", key: "flamefridge_g" };
const LIMIT = { tex: String.raw`\zeta_{\max}`, key: "flamefridge_zetamax" };

export const CHECKS = exhibitChecks(cases, {
  limit: {
    tex: String.raw`\begin{aligned} \zeta_{\max} &= \Big(1 - \frac{T_o}{T_g}\Big)\,\frac{T_e}{T_o - T_e} \\ &= \frac{150}{448.15}\cdot\frac{263.15}{35} \end{aligned}`,
    symbols: [LIMIT, HOT, ROOM, COLD],
  },
  reversible: {
    tex: String.raw`\begin{aligned} \dot S &= \frac{\dot Q_o}{T_o} - \frac{\dot Q_g}{T_g} - \frac{\dot Q_e}{T_e} \\ &= 0 \end{aligned}`,
    symbols: [
      { tex: String.raw`\dot S`, key: "flamefridge_S", unit: "W/K" },
      { tex: String.raw`\dot Q_o`, key: "flamefridge_Qo", unit: "W" },
      FLAME,
      DRAWN,
      ROOM,
      HOT,
      COLD,
    ],
  },
  small: {
    tex: String.raw`\begin{aligned} \zeta &= g\,\zeta_{\max} \\ g &= 0.08, \quad \zeta_{\max} = 2.52 \end{aligned}`,
    symbols: [RATIO, SHARE, LIMIT],
  },
  unit: {
    tex: String.raw`\begin{aligned} \zeta &= g\,\zeta_{\max} \\ g &= 0.08, \quad \zeta_{\max} = 2.37 \end{aligned}`,
    symbols: [RATIO, SHARE, LIMIT],
  },
  pressure: {
    tex: String.raw`\begin{aligned} p &= p_s(T_o + \Delta T) \\ T_o &= 300.15\ \text{K} \\ \Delta T &= 10\ \text{K} \end{aligned}`,
    symbols: [
      { tex: "p", key: "flamefridge_p", unit: "bar" },
      { tex: "p_s", key: "flamefridge_ps", unit: "bar" },
      ROOM,
      { tex: String.raw`\Delta T`, key: "flamefridge_dT", unit: "K" },
    ],
  },
  ammonia: {
    tex: String.raw`\begin{aligned} \dot m &= \frac{g\,\zeta_{\max}\,\dot Q_g}{q} \\ \dot Q_g &= 120\ \text{W} \\ q &= 1084\ \text{J/g} \end{aligned}`,
    symbols: [
      { tex: String.raw`\dot m`, key: "flamefridge_m", unit: "g/s" },
      SHARE,
      LIMIT,
      FLAME,
      { tex: "q", key: "flamefridge_q", unit: "J/g" },
    ],
  },
});
