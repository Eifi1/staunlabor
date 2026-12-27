import { exhibitChecks } from "../check-types";
import cases from "./seawater.json";

const COUNTER = { tex: String.raw`\pi_0`, key: "seawater_pi0", unit: "Pa" };
const SHARE = { tex: "Y", key: "seawater_Y" };
const PRICE = { tex: "W", key: "seawater_W", unit: "J/m³" };
const PUSH = { tex: "P", key: "seawater_P", unit: "Pa" };
const PUMP = { tex: String.raw`\eta_\mathrm{p}`, key: "seawater_pump" };

export const CHECKS = exhibitChecks(cases, {
  osmotic: {
    tex: String.raw`\pi_0 = i\,c\,R\,T`,
    symbols: [
      COUNTER,
      { tex: "i", key: "seawater_i" },
      { tex: "c", key: "seawater_c", unit: "mol/m³" },
      { tex: "R", key: "seawater_R", unit: "J/(mol·K)" },
      { tex: "T", key: "seawater_T", unit: "K" },
    ],
  },
  brine: {
    tex: String.raw`S = \frac{S_0}{1 - Y}`,
    symbols: [{ tex: "S", key: "seawater_S", unit: "g/L" }, { tex: "S_0", key: "seawater_S0", unit: "g/L" }, SHARE],
  },
  least: {
    tex: String.raw`W = \frac{\pi_0}{Y}\,\ln\frac{1}{1 - Y}`,
    symbols: [PRICE, COUNTER, SHARE],
  },
  single: {
    tex: String.raw`W = P = \frac{\pi_0}{1 - Y}`,
    symbols: [PRICE, PUSH, COUNTER, SHARE],
  },
  without: {
    tex: String.raw`W = \frac{P}{\eta_\mathrm{p}\,Y}`,
    symbols: [PRICE, PUSH, PUMP, SHARE],
  },
  exchanger: {
    tex: String.raw`W = \frac{P\,\bigl(1 - \eta_\mathrm{x}\,(1 - Y)\bigr)}{\eta_\mathrm{p}\,Y}`,
    symbols: [PRICE, PUSH, { tex: String.raw`\eta_\mathrm{x}`, key: "seawater_exchanger" }, PUMP, SHARE],
  },
});
