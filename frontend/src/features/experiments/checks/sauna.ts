import { exhibitChecks } from "../check-types";
import cases from "./sauna.json";

const T0 = { tex: "T_0", key: "sauna_T0", unit: "°C" };
const TK = { tex: "T_K", key: "sauna_TK", unit: "°C" };
const eH = { tex: "e_H", key: "sauna_eH", unit: "W·s½/(m²·K)" };
const eB = { tex: "e_B", key: "sauna_eB", unit: "W·s½/(m²·K)" };
const TB = { tex: "T_B", key: "sauna_TB", unit: "°C" };
const t = { tex: "t", key: "sauna_t", unit: "s" };
const phi = { tex: String.raw`\varphi`, key: "sauna_phi" };

const CONTACT = { tex: String.raw`T_K = \frac{e_H\,T_0 + e_B\,T_B}{e_H + e_B}`, symbols: [TK, T0, TB, eH, eB] };

export const CHECKS = exhibitChecks(cases, {
  load: {
    tex: String.raw`\bar q = \frac{Q}{t}`,
    symbols: [
      { tex: String.raw`\bar q`, key: "sauna_qbar", unit: "W/m²" },
      { tex: "Q", key: "sauna_Q", unit: "J/m²" },
      t,
    ],
  },
  dew: {
    tex: String.raw`p_s(T_d) = \varphi\,p_s(T_L)`,
    symbols: [
      { tex: "T_d", key: "sauna_Td", unit: "°C" },
      { tex: "T_L", key: "sauna_TL", unit: "°C" },
      { tex: "p_s", key: "sauna_ps", unit: "kPa" },
      phi,
    ],
  },
  steel: CONTACT,
  ladle: {
    tex: String.raw`p = \varphi\,p_s(T_L) + \frac{m\,R_W\,T_L}{V}`,
    symbols: [
      { tex: "p", key: "sauna_p", unit: "Pa" },
      phi,
      { tex: "p_s(T_L)", key: "sauna_psL", unit: "Pa" },
      { tex: "m", key: "sauna_m", unit: "kg" },
      { tex: "R_W", key: "sauna_RW", unit: "J/(kg·K)" },
      { tex: "T_L", key: "sauna_TLK", unit: "K" },
      { tex: "V", key: "sauna_V", unit: "m³" },
    ],
  },
  course: {
    tex: String.raw`\begin{gathered} \varrho\,c\,\frac{\partial T}{\partial t} = k\,\frac{\partial^2 T}{\partial z^2} \\ -k\,\frac{\partial T}{\partial z}\Big|_{z=0} = q(T) \end{gathered}`,
    symbols: [
      { tex: "T", key: "sauna_T", unit: "°C" },
      t,
      { tex: "z", key: "sauna_z", unit: "m" },
      { tex: "k", key: "sauna_k", unit: "W/(m·K)" },
      { tex: String.raw`\varrho\,c`, key: "sauna_rhoc", unit: "J/(m³·K)" },
      { tex: "q(T)", key: "sauna_q", unit: "W/m²" },
    ],
  },
  bearable: CONTACT,
});
