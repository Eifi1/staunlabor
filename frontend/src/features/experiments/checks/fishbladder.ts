import { exhibitChecks } from "../check-types";
import cases from "./fishbladder.json";

const RIGHT = { tex: "V_n", key: "fishbladder_Vn", unit: "ml" };
const PRESSURE = { tex: "P", key: "fishbladder_P", unit: "atm" };
const BALANCE = { tex: "P_0", key: "fishbladder_P0", unit: "atm" };
const DEPTH = { tex: "z", key: "fishbladder_z", unit: "m" };
const BROUGHT = { tex: String.raw`\dot V_+`, key: "fishbladder_brought", unit: "ml/min" };
const TAKEN = { tex: String.raw`\dot V_-`, key: "fishbladder_taken", unit: "ml/min" };

export const CHECKS = exhibitChecks(cases, {
  right: {
    tex: String.raw`V_n = \frac{M\left(1 - \varrho_w/\varrho_f\right)}{\varrho_w}`,
    symbols: [
      RIGHT,
      { tex: "M", key: "fishbladder_M", unit: "kg" },
      { tex: String.raw`\varrho_w`, key: "fishbladder_rw", unit: "kg/m³" },
      { tex: String.raw`\varrho_f`, key: "fishbladder_rf", unit: "kg/m³" },
    ],
  },
  doubled: {
    tex: String.raw`P\,V = P_0\,V_n`,
    symbols: [PRESSURE, { tex: "V", key: "fishbladder_V", unit: "ml" }, BALANCE, RIGHT],
  },
  easy: {
    tex: String.raw`z = 10\left(\frac{P_0}{0.89} - 1\right)`,
    symbols: [DEPTH, BALANCE],
  },
  sinking: {
    tex: String.raw`v = \frac{10\,\dot V_+}{V_n}`,
    symbols: [{ tex: "v", key: "fishbladder_v", unit: "m/h" }, BROUGHT, RIGHT],
  },
  perch: {
    tex: String.raw`z = 10\,\bigl(0.84\,P_0 - 1\bigr)`,
    symbols: [DEPTH, BALANCE],
  },
  hours: {
    tex: String.raw`t = \frac{V_n\,(P_0 - P)}{\dot V_-}`,
    symbols: [{ tex: "t", key: "fishbladder_t", unit: "h" }, RIGHT, BALANCE, PRESSURE, TAKEN],
  },
});
