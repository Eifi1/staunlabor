import { exhibitChecks } from "../check-types";
import cases from "./magicmug.json";

const T1 = { tex: "T_1", key: "magicmug_T1", unit: "°C" };
const T2 = { tex: "T_2", key: "magicmug_T2", unit: "°C" };
const T3 = { tex: "T_3", key: "magicmug_T3", unit: "°C" };
const T4 = { tex: "T_4", key: "magicmug_T4", unit: "°C" };
const SHARE = { tex: "f", key: "magicmug_f" };
const WALL = { tex: "T", key: "magicmug_T", unit: "°C" };
const COMMON = { tex: String.raw`T_\mathrm{m}`, key: "magicmug_Tm", unit: "°C" };
const ROOM = { tex: String.raw`T_\mathrm{r}`, key: "magicmug_Tr", unit: "°C" };
const DRINK_HEAT = { tex: String.raw`C_\mathrm{d}`, key: "magicmug_Cd", unit: "J/K" };
const WALL_HEAT = { tex: String.raw`C_\mathrm{w}`, key: "magicmug_Cw", unit: "J/K" };

export const CHECKS = exhibitChecks(cases, {
  melting: {
    tex: String.raw`T(f = 0) = T_\mathrm{melt}`,
    symbols: [
      { tex: "T(f = 0)", key: "magicmug_Tclear", unit: "°C" },
      { tex: String.raw`T_\mathrm{melt}`, key: "magicmug_Tmelt", unit: "°C" },
    ],
  },
  width: {
    tex: String.raw`\Delta T = \frac{T_1 + T_2}{2} - \frac{T_3 + T_4}{2}`,
    symbols: [{ tex: String.raw`\Delta T`, key: "magicmug_width", unit: "°C" }, T1, T2, T3, T4],
  },
  pen: {
    tex: String.raw`\begin{gathered} T_\mathrm{max} > T_2 \ \text{,}\ \ T > T_3 \\ \Rightarrow\ f = 0 \end{gathered}`,
    symbols: [{ tex: String.raw`T_\mathrm{max}`, key: "magicmug_Tmax", unit: "°C" }, WALL, T2, T3, SHARE],
  },
  warm_day: {
    tex: String.raw`f = \frac{T_2 - T}{T_2 - T_1} = \frac{38 - 30}{38 - 22}`,
    symbols: [SHARE, WALL, T1, T2],
  },
  evening: {
    tex: String.raw`T_\mathrm{m} = \frac{C_\mathrm{d}\,T_\mathrm{d} + C_\mathrm{w}\,T_\mathrm{r}}{C_\mathrm{d} + C_\mathrm{w}}`,
    symbols: [COMMON, { tex: String.raw`T_\mathrm{d}`, key: "magicmug_Td", unit: "°C" }, ROOM, DRINK_HEAT, WALL_HEAT],
  },
  returning: {
    tex: String.raw`t = \frac{C_\mathrm{d} + C_\mathrm{w}}{K}\,\ln\frac{T_\mathrm{m} - T_\mathrm{r}}{T_3 - T_\mathrm{r}}`,
    symbols: [
      { tex: "t", key: "magicmug_t", unit: "s" },
      DRINK_HEAT,
      WALL_HEAT,
      { tex: "K", key: "magicmug_K", unit: "W/K" },
      COMMON,
      T3,
      ROOM,
    ],
  },
});
