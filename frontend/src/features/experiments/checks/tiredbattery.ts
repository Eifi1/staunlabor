import { exhibitChecks } from "../check-types";
import cases from "./tiredbattery.json";

const S = {
  V: { tex: "V", key: "tiredbattery_V", unit: "V" },
  V0: { tex: "V_0", key: "tiredbattery_V0", unit: "V" },
  r: { tex: "r", key: "tiredbattery_r", unit: "Ω" },
  P: { tex: "P", key: "tiredbattery_P", unit: "W" },
  t: { tex: "t", key: "tiredbattery_t", unit: "h" },
  Q: { tex: "Q", key: "tiredbattery_Q", unit: "Ah" },
  I: { tex: "I", key: "tiredbattery_I", unit: "A" },
  Vmin: { tex: String.raw`V_\text{min}`, key: "tiredbattery_Vmin", unit: "V" },
  VT: { tex: String.raw`V_\text{T}`, key: "tiredbattery_VT", unit: "V" },
  PT: { tex: String.raw`P_\text{T}`, key: "tiredbattery_PT", unit: "W" },
  f: { tex: "f", key: "tiredbattery_f" },
  Vm: { tex: String.raw`\bar V`, key: "tiredbattery_Vm", unit: "V" },
};
const UNDER = {
  tex: String.raw`V = \tfrac12\left(V_0 + \sqrt{V_0^2 - 4\,r\,P}\right)`,
  symbols: [S.V, S.V0, S.r, S.P],
};

export const CHECKS = exhibitChecks(cases, {
  loaded: UNDER,
  tester: UNDER,
  half: { tex: String.raw`t = \frac{Q\,\bar V}{P}`, symbols: [S.t, S.Q, S.Vm, S.P] },
  dark: { tex: String.raw`V_\text{min}\,(V_0 - V_\text{min}) = r\,P`, symbols: [S.Vmin, S.V0, S.r, S.P] },
  frost: {
    tex: String.raw`r = f\,\frac{(V_0 - V_\text{T})\,V_\text{T}}{P_\text{T}}`,
    symbols: [S.r, S.f, S.V0, S.VT, S.PT],
  },
  clock: { tex: String.raw`t = \frac{Q}{I}`, symbols: [S.t, S.Q, S.I] },
});
