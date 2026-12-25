import { exhibitChecks } from "../check-types";
import cases from "./fridgeopen.json";

const POWER = { tex: "P", key: "fridgeopen_P", unit: "W" };
const COP = { tex: String.raw`\varepsilon`, key: "fridgeopen_eps" };
const TIME = { tex: "t", key: "fridgeopen_t", unit: "s" };
const AREA = { tex: "A", key: "fridgeopen_A", unit: "m²" };
const PER_AREA = { tex: "c_A", key: "fridgeopen_cA", unit: "J/(K·m²)" };
const LOSS = { tex: "K", key: "fridgeopen_K", unit: "W/K" };
const LAG = { tex: String.raw`\tau`, key: "fridgeopen_tau", unit: "s" };
const TEMPERATURE = { tex: "T", key: "fridgeopen_T", unit: "°C" };
const SURROUNDINGS = { tex: "T_0", key: "fridgeopen_T0", unit: "°C" };

export const CHECKS = exhibitChecks(cases, {
  moved: {
    tex: String.raw`\dot Q_2 = (\varepsilon + 1)\,P`,
    symbols: [{ tex: String.raw`\dot Q_2`, key: "fridgeopen_out", unit: "W" }, COP, POWER],
  },
  economical: {
    tex: String.raw`E = d\,P\,t`,
    symbols: [
      { tex: "E", key: "fridgeopen_E", unit: "kWh" },
      { tex: "d", key: "fridgeopen_d" },
      { tex: "P", key: "fridgeopen_P", unit: "kW" },
      { tex: "t", key: "fridgeopen_t", unit: "h" },
    ],
  },
  sealed: {
    tex: String.raw`T - T_0 = \frac{P\,t}{c_A\,A}`,
    symbols: [TEMPERATURE, SURROUNDINGS, POWER, TIME, PER_AREA, AREA],
  },
  day: {
    tex: String.raw`T = T_0 + \frac{P}{K}\left(1 - e^{-t/\tau}\right)`,
    symbols: [TEMPERATURE, SURROUNDINGS, POWER, LOSS, TIME, LAG],
  },
  outdoors: {
    tex: String.raw`T = T_0 - \frac{\varepsilon P}{K}\left(1 - e^{-t/\tau}\right)`,
    symbols: [TEMPERATURE, SURROUNDINGS, COP, POWER, LOSS, TIME, LAG],
  },
  rests: {
    tex: String.raw`t = \frac{c_A\,A\,(T_0 - T)}{\varepsilon\,P}`,
    symbols: [TIME, PER_AREA, AREA, SURROUNDINGS, TEMPERATURE, COP, POWER],
  },
});
