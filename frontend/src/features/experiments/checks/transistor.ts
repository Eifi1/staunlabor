import { exhibitChecks } from "../check-types";
import cases from "./transistor.json";

export const CHECKS = exhibitChecks(cases, {
  open: {
    tex: String.raw`K\left((V_{GS} - V_T)\,V_{DS} - \tfrac{1}{2}V_{DS}^2\right) = \frac{U - V_{DS}}{R}`,
    symbols: [
      { tex: "V_{DS}", key: "transistor_VDS", unit: "V" },
      { tex: "V_{GS}", key: "transistor_VGS", unit: "V" },
      { tex: "V_T", key: "transistor_VT", unit: "V" },
      { tex: "K", key: "transistor_K", unit: "A/V²" },
      { tex: "U", key: "transistor_U", unit: "V" },
      { tex: "R", key: "transistor_R", unit: "Ω" },
    ],
  },
  pinched: {
    tex: String.raw`I = \tfrac{1}{2}K\,(V_{GS} - V_T)^2`,
    symbols: [
      { tex: "I", key: "transistor_I", unit: "A" },
      { tex: "K", key: "transistor_K", unit: "A/V²" },
      { tex: "V_{GS}", key: "transistor_VGS", unit: "V" },
      { tex: "V_T", key: "transistor_VT", unit: "V" },
    ],
  },
  lamp: {
    tex: String.raw`I = K\int_0^{V_{DS}} (V_{GS} - V_T - V)\,\mathrm{d}V = \frac{U - V_{DS}}{R}`,
    symbols: [
      { tex: "I", key: "transistor_I", unit: "A" },
      { tex: "K", key: "transistor_K", unit: "A/V²" },
      { tex: "V_{DS}", key: "transistor_VDS", unit: "V" },
      { tex: "V_{GS}", key: "transistor_VGS", unit: "V" },
      { tex: "V_T", key: "transistor_VT", unit: "V" },
      { tex: "V", key: "transistor_V", unit: "V" },
      { tex: "U", key: "transistor_U", unit: "V" },
      { tex: "R", key: "transistor_R", unit: "Ω" },
    ],
  },
  pair: {
    tex: String.raw`\begin{gathered} \tfrac{1}{2}K\,a^2 = K\left(b\,v - \tfrac{1}{2}v^2\right), \qquad V_\mathrm{out} = U - v \\ a = V_\mathrm{in} - V_T, \qquad b = U - V_\mathrm{in} - V_T \end{gathered}`,
    symbols: [
      { tex: "K", key: "transistor_K", unit: "A/V²" },
      { tex: "a", key: "transistor_a", unit: "V" },
      { tex: "b", key: "transistor_b", unit: "V" },
      { tex: "v", key: "transistor_v", unit: "V" },
      { tex: String.raw`V_\mathrm{out}`, key: "transistor_Vout", unit: "V" },
      { tex: String.raw`V_\mathrm{in}`, key: "transistor_Vin", unit: "V" },
      { tex: "V_T", key: "transistor_VT", unit: "V" },
      { tex: "U", key: "transistor_U", unit: "V" },
    ],
  },
  seep: {
    tex: String.raw`\frac{I}{I_T} = 10^{-(V_T - V_{GS})/S}, \qquad S = \ln 10 \cdot \frac{k T}{q}`,
    symbols: [
      { tex: "I", key: "transistor_I", unit: "A" },
      { tex: "I_T", key: "transistor_IT", unit: "A" },
      { tex: "V_T", key: "transistor_VT", unit: "V" },
      { tex: "V_{GS}", key: "transistor_VGS", unit: "V" },
      { tex: "S", key: "transistor_S", unit: "V" },
      { tex: "k", key: "transistor_kB", unit: "J/K" },
      { tex: "T", key: "transistor_T", unit: "K" },
      { tex: "q", key: "transistor_q", unit: "C" },
    ],
  },
  energy: {
    tex: String.raw`E = C\,U^2`,
    symbols: [
      { tex: "E", key: "transistor_E", unit: "J" },
      { tex: "C", key: "transistor_C", unit: "F" },
      { tex: "U", key: "transistor_U", unit: "V" },
    ],
  },
});
