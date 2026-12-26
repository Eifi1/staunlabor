import { exhibitChecks } from "../check-types";
import cases from "./invisibleink.json";

const DELTA = { tex: String.raw`\Delta E`, key: "invisibleink_E" };
const MOST = { tex: "E_m", key: "invisibleink_Em" };
const GROWN = { tex: "x", key: "invisibleink_x" };
const STEEP = { tex: "n", key: "invisibleink_n" };
const TIME = { tex: "t", key: "invisibleink_t", unit: "s" };
const HALF = { tex: "t_h", key: "invisibleink_th", unit: "s" };
const PACE = { tex: "p", key: "invisibleink_p" };
const HEAD = { tex: "A", key: "invisibleink_A" };
const ENERGY = { tex: "E_a", key: "invisibleink_Ea", unit: "J/mol" };
const GAS = { tex: "R", key: "invisibleink_R", unit: "J/(mol·K)" };
const KEPT = { tex: "T", key: "invisibleink_T", unit: "K" };
const MEASURED = { tex: "T_0", key: "invisibleink_T0", unit: "K" };
const SEEN = { tex: "E_s", key: "invisibleink_Es" };

const CURVE = String.raw`\Delta E = E_m\,\frac{x^n}{1 + x^n}`;

export const CHECKS = exhibitChecks(cases, {
  day: {
    tex: String.raw`\begin{gathered} ${CURVE} \\ x = \frac{t}{t_h} \end{gathered}`,
    symbols: [DELTA, MOST, GROWN, STEEP, TIME, HALF],
  },
  cooler: {
    tex: String.raw`\begin{gathered} ${CURVE} \\ x = p\,\frac{t}{t_h} \end{gathered}`,
    symbols: [DELTA, MOST, GROWN, STEEP, PACE, TIME, HALF],
  },
  ten: {
    tex: String.raw`p = e^{\frac{E_a}{R}\left(\frac{1}{T_0} - \frac{1}{T}\right)}`,
    symbols: [PACE, ENERGY, GAS, MEASURED, KEPT],
  },
  cloth: {
    tex: String.raw`\begin{aligned} W = Y & + 800\,(x_n - x) \\ & + 1700\,(y_n - y) \end{aligned}`,
    symbols: [
      { tex: "W", key: "invisibleink_W" },
      { tex: "Y", key: "invisibleink_Y" },
      { tex: String.raw`x,\,y`, key: "invisibleink_xy" },
      { tex: String.raw`x_n,\,y_n`, key: "invisibleink_xyn" },
    ],
  },
  turns: {
    tex: String.raw`t_s = \frac{t_h}{A\,p}\left(\frac{E_s}{E_m - E_s}\right)^{1/n}`,
    symbols: [{ tex: "t_s", key: "invisibleink_ts", unit: "s" }, HALF, HEAD, PACE, SEEN, MOST, STEEP],
  },
  matching: {
    tex: String.raw`\frac{1}{T'} = \frac{1}{T} + \frac{R}{E_a}\,\ln A`,
    symbols: [{ tex: "T'", key: "invisibleink_Tp", unit: "K" }, KEPT, GAS, ENERGY, HEAD],
  },
});
