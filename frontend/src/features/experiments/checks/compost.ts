import { exhibitChecks } from "../check-types";
import cases from "./compost.json";

export const CHECKS = exhibitChecks(cases, {
  cardinal: {
    tex: String.raw`f(T) = \frac{(T - T_{\max})\,(T - T_{\min})^2}{(T_{\mathrm{opt}} - T_{\min})\,\bigl[(T_{\mathrm{opt}} - T_{\min})\,(T - T_{\mathrm{opt}}) - (T_{\mathrm{opt}} - T_{\max})\,(T_{\mathrm{opt}} + T_{\min} - 2T)\bigr]}`,
    symbols: [
      { tex: "f", key: "compost_f" },
      { tex: "T", key: "compost_T", unit: "°C" },
      { tex: String.raw`T_{\min}, T_{\mathrm{opt}}, T_{\max}`, key: "compost_Tcard", unit: "°C" },
    ],
  },
  oxygen: {
    tex: String.raw`q = \frac{\Delta H_c}{6\,M_{\mathrm{O_2}}} \approx 14.0\ \mathrm{kJ/g}`,
    symbols: [
      { tex: "q", key: "compost_q", unit: "kJ/g" },
      { tex: String.raw`\Delta H_c`, key: "compost_Hc", unit: "kJ/mol" },
      { tex: String.raw`M_{\mathrm{O_2}}`, key: "compost_MO2", unit: "g/mol" },
    ],
  },
  heatup: {
    tex: String.raw`t_{50} \approx 2.5\ \mathrm{d}`,
    symbols: [{ tex: "t_{50}", key: "compost_t50", unit: "d" }],
  },
  hot: {
    tex: String.raw`T_{\mathrm{peak}} \approx 65\,{}^\circ\mathrm{C}`,
    symbols: [{ tex: String.raw`T_{\mathrm{peak}}`, key: "compost_Tpeak", unit: "°C" }],
  },
  course: {
    tex: String.raw`C\,\frac{\mathrm{d}T}{\mathrm{d}t} = H\,k\,f(T)\,B - U A\,(T - T_a), \qquad \frac{\mathrm{d}B}{\mathrm{d}t} = -k\,f(T)\,B`,
    symbols: [
      { tex: "C", key: "compost_C", unit: "J/K" },
      { tex: "T, T_a", key: "compost_Tta", unit: "°C" },
      { tex: "t", key: "compost_t", unit: "s" },
      { tex: "H", key: "compost_H", unit: "J/kg" },
      { tex: "k", key: "compost_k", unit: "1/s" },
      { tex: "f", key: "compost_f" },
      { tex: "B", key: "compost_B", unit: "kg" },
      { tex: "U", key: "compost_U", unit: "W/(m²·K)" },
      { tex: "A", key: "compost_A", unit: "m²" },
    ],
  },
  balance: {
    tex: String.raw`Q = \int_0^t U A\,(T - T_a)\,\mathrm{d}t + C\,(T - T_a) + H\,B_r\,\bigl(1 - e^{-k f(T_a)\,t}\bigr)`,
    symbols: [
      { tex: "Q", key: "compost_Q", unit: "J" },
      { tex: "U", key: "compost_U", unit: "W/(m²·K)" },
      { tex: "A", key: "compost_A", unit: "m²" },
      { tex: "T, T_a", key: "compost_Tta", unit: "°C" },
      { tex: "t", key: "compost_t", unit: "s" },
      { tex: "C", key: "compost_C", unit: "J/K" },
      { tex: "H", key: "compost_H", unit: "J/kg" },
      { tex: "B_r", key: "compost_Br", unit: "kg" },
      { tex: "k", key: "compost_k", unit: "1/s" },
      { tex: "f", key: "compost_f" },
    ],
  },
});
