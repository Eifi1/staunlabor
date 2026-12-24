import { exhibitChecks } from "../check-types";
import cases from "./heatpack.json";

export const CHECKS = exhibitChecks(cases, {
  melting: {
    tex: String.raw`T_{\max} = T_m = 58\,{}^\circ\mathrm{C}`,
    symbols: [
      { tex: String.raw`T_{\max}`, key: "heatpack_Tmax", unit: "°C" },
      { tex: "T_m", key: "heatpack_Tm", unit: "°C" },
    ],
  },
  share: {
    tex: String.raw`f\,L = c_l\,(T_m - T_0) \ \Rightarrow\ f = \frac{c_l\,(T_m - T_0)}{L}`,
    symbols: [
      { tex: "f", key: "heatpack_f" },
      { tex: "L", key: "heatpack_L", unit: "J/kg" },
      { tex: "c_l", key: "heatpack_cl", unit: "J/(kg·K)" },
      { tex: "T_m", key: "heatpack_Tm", unit: "°C" },
      { tex: "T_0", key: "heatpack_T0", unit: "°C" },
    ],
  },
  plateau: {
    tex: String.raw`m\,L\,\frac{\mathrm{d}s}{\mathrm{d}t} = UA\,(T_m - T_a) \ \Rightarrow\ t_p = \frac{(1 - f)\,m\,L}{UA\,(T_m - T_a)}`,
    symbols: [
      { tex: "t_p", key: "heatpack_tp", unit: "s" },
      { tex: "s", key: "heatpack_s" },
      { tex: "f", key: "heatpack_f" },
      { tex: "m", key: "heatpack_m", unit: "kg" },
      { tex: "L", key: "heatpack_L", unit: "J/kg" },
      { tex: "UA", key: "heatpack_UA", unit: "W/K" },
      { tex: "T_m, T_a", key: "heatpack_Tma", unit: "°C" },
    ],
  },
  newton: {
    tex: String.raw`m\,c_s\,\frac{\mathrm{d}T}{\mathrm{d}t} = -UA\,(T - T_a), \qquad \frac{1}{U} = \frac{1}{h} + \frac{d}{k}`,
    symbols: [
      { tex: "m", key: "heatpack_m", unit: "kg" },
      { tex: "c_s", key: "heatpack_cs", unit: "J/(kg·K)" },
      { tex: "T, T_a", key: "heatpack_Tta", unit: "°C" },
      { tex: "t", key: "heatpack_t", unit: "s" },
      { tex: "U", key: "heatpack_U", unit: "W/(m²·K)" },
      { tex: "A", key: "heatpack_A", unit: "m²" },
      { tex: "h", key: "heatpack_h", unit: "W/(m²·K)" },
      { tex: "d", key: "heatpack_d", unit: "m" },
      { tex: "k", key: "heatpack_k", unit: "W/(m·K)" },
    ],
  },
  content: {
    tex: String.raw`E = \frac{1}{m}\int UA\,(T_s - T_a)\,\mathrm{d}t = L - (T_m - T_{end})\,(c_l - c_s)`,
    symbols: [
      { tex: "E", key: "heatpack_E", unit: "J/kg" },
      { tex: "T_s", key: "heatpack_Ts", unit: "°C" },
      { tex: "T_a, T_{end}", key: "heatpack_Tend", unit: "°C" },
      { tex: "UA", key: "heatpack_UA", unit: "W/K" },
      { tex: "c_l, c_s", key: "heatpack_cls", unit: "J/(kg·K)" },
      { tex: "L", key: "heatpack_L", unit: "J/kg" },
    ],
  },
  surface: {
    tex: String.raw`T_{s,\max} = 56.2\,{}^\circ\mathrm{C} \ \approx\ T_m = 58\,{}^\circ\mathrm{C}`,
    symbols: [
      { tex: String.raw`T_{s,\max}`, key: "heatpack_Tsurf", unit: "°C" },
      { tex: "T_m", key: "heatpack_Tm", unit: "°C" },
    ],
  },
});
