import { exhibitChecks } from "../check-types";
import cases from "./steamburn.json";

const L = { tex: "L", key: "steamburn_L", unit: "J/g" };
const c = { tex: "c", key: "steamburn_c", unit: "J/(g·K)" };
const TS = { tex: "T_S", key: "steamburn_TS", unit: "°C" };
const T = { tex: "T", key: "steamburn_T", unit: "°C" };
const m = { tex: "m", key: "steamburn_m", unit: "g" };
const QD = { tex: "Q_D", key: "steamburn_QD", unit: "J" };
const mM = { tex: "m_M", key: "steamburn_mM", unit: "g" };
const cM = { tex: "c_M", key: "steamburn_cM", unit: "J/(g·K)" };
const TZ = { tex: "T_Z", key: "steamburn_TZ", unit: "°C" };
const T0 = { tex: "T_0", key: "steamburn_T0", unit: "°C" };
const mD = { tex: "m_D", key: "steamburn_mD", unit: "g" };
const x = { tex: "x", key: "steamburn_x" };

const STEAM = String.raw`m_D = \frac{m_M\,c_M\,(T_Z - T_0)}{x\,L + c\,(T_S - T_Z)}`;

export const CHECKS = exhibitChecks(cases, {
  five: {
    tex: String.raw`\frac{Q_K}{Q_A} = \frac{L}{c\,(T_S - T)}`,
    symbols: [
      { tex: "Q_K", key: "steamburn_QK", unit: "J" },
      { tex: "Q_A", key: "steamburn_QA", unit: "J" },
      L,
      c,
      TS,
      T,
    ],
  },
  table: {
    tex: String.raw`Q_D = m\,L + m\,c\,(T_S - T)`,
    symbols: [QD, m, L, c, TS, T],
  },
  machine: { tex: STEAM, symbols: [mD, mM, cM, TZ, T0, x, L, c, TS] },
  skin: {
    tex: String.raw`\frac{Q_D}{Q_W} = 1 + \frac{L}{c\,(T_S - T)}`,
    symbols: [QD, { tex: "Q_W", key: "steamburn_QW", unit: "J" }, L, c, TS, T],
  },
  jug: { tex: STEAM, symbols: [mD, mM, cM, TZ, T0, x, L, c, TS] },
  pour: {
    tex: String.raw`m_W = \frac{m_M\,c_M\,(T_Z - T_0)}{c\,(T_S - T_Z)}`,
    symbols: [{ tex: "m_W", key: "steamburn_mW", unit: "g" }, mM, cM, TZ, T0, c, TS],
  },
});
