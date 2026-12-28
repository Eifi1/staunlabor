import { exhibitChecks } from "../check-types";
import cases from "./winterrange.json";

const STORE = { tex: "C", key: "winterrange_C", unit: "J/K" };
const LOSS = { tex: "k", key: "winterrange_k", unit: "W/K" };
const HEATER = { tex: "P", key: "winterrange_P", unit: "W" };
const OUTSIDE = { tex: "T", key: "winterrange_T", unit: "°C" };
const INSIDE = { tex: String.raw`T_\text{z}`, key: "winterrange_Tz", unit: "°C" };
const WARM = { tex: String.raw`t_\text{w}`, key: "winterrange_tw", unit: "s" };
const HOLD = { tex: String.raw`P_\text{h}`, key: "winterrange_Ph", unit: "W" };
const MORE = { tex: String.raw`\Delta E`, key: "winterrange_dE", unit: "J" };

export const CHECKS = exhibitChecks(cases, {
  minutes: {
    tex: String.raw`t_\text{w} = \frac{C}{k}\,\ln\frac{P}{P - k\,(T_\text{z} - T)}`,
    symbols: [WARM, STORE, LOSS, HEATER, INSIDE, OUTSIDE],
  },
  heat: {
    tex: String.raw`\begin{aligned} P\,t_\text{w} &= C\,(T_\text{z} - T) \\ &+ k \int_0^{t_\text{w}} (T_\text{i} - T)\,\mathrm{d}t \end{aligned}`,
    symbols: [
      HEATER,
      WARM,
      STORE,
      INSIDE,
      OUTSIDE,
      LOSS,
      { tex: String.raw`T_\text{i}`, key: "winterrange_Ti", unit: "°C" },
    ],
  },
  night: {
    tex: String.raw`\begin{gathered} P_\text{h} + P_\text{n} \\ P_\text{h} = k\,(T_\text{z} - T) \end{gathered}`,
    symbols: [HOLD, { tex: String.raw`P_\text{n}`, key: "winterrange_Pn", unit: "W" }, LOSS, INSIDE, OUTSIDE],
  },
  short: {
    tex: String.raw`\Delta E = E(-7\ °\text{C}) - E(23\ °\text{C})`,
    symbols: [MORE, { tex: "E(T)", key: "winterrange_ET", unit: "J" }],
  },
  air: {
    tex: String.raw`\frac{F_\text{L}(T)}{F_\text{L}(20\ °\text{C})} = \frac{\rho(T)}{\rho(20\ °\text{C})}`,
    symbols: [
      { tex: String.raw`F_\text{L}(T)`, key: "winterrange_FL", unit: "N" },
      { tex: String.raw`\rho(T)`, key: "winterrange_rho", unit: "kg/m³" },
      OUTSIDE,
    ],
  },
  tyres: {
    tex: String.raw`\begin{gathered} \frac{F_\text{R}(T)}{F_\text{R}(20\ °\text{C})} \\ {} = \frac{1 - 5\,\text{K}\cdot K}{1 + K\,(T - 25\ °\text{C})} \end{gathered}`,
    symbols: [
      { tex: String.raw`F_\text{R}(T)`, key: "winterrange_FR", unit: "N" },
      { tex: "K", key: "winterrange_K", unit: "1/K" },
      OUTSIDE,
    ],
  },
});
