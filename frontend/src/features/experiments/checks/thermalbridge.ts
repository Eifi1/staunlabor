import { exhibitChecks } from "../check-types";
import cases from "./thermalbridge.json";

const AIRS = [
  { tex: "T_i", key: "thermalbridge_Ti", unit: "°C" },
  { tex: "T_e", key: "thermalbridge_Te", unit: "°C" },
] as const;
const RESISTANCES = [
  { tex: "R_i", key: "thermalbridge_Ri", unit: "m²·K/W" },
  { tex: "R_e", key: "thermalbridge_Re", unit: "m²·K/W" },
  { tex: "R_W", key: "thermalbridge_RW", unit: "m²·K/W" },
] as const;
const AIR = [
  { tex: String.raw`\varphi`, key: "thermalbridge_phi", unit: "%" },
  { tex: "e_s", key: "thermalbridge_es", unit: "Pa" },
  { tex: "T_i", key: "thermalbridge_Ti", unit: "°C" },
] as const;

export const CHECKS = exhibitChecks(cases, {
  cavity: {
    tex: String.raw`\begin{gathered} U = \frac{1}{R_i + R_W + R_e} \\ {} = \frac{1}{1.64}\ \mathrm{W/(m^2K)} \end{gathered}`,
    symbols: [{ tex: "U", key: "thermalbridge_U", unit: "W/(m²·K)" }, ...RESISTANCES],
  },
  mould: {
    tex: String.raw`\begin{gathered} 0.8\,e_s(T_{80}) = \varphi\,e_s(T_i) \\ T_i = 22\,^\circ\mathrm{C}, \quad \varphi = 50\,\% \end{gathered}`,
    symbols: [{ tex: "T_{80}", key: "thermalbridge_T80", unit: "°C" }, ...AIR],
  },
  dew: {
    tex: String.raw`\begin{gathered} e_s(T_d) = \varphi\,e_s(T_i) \\ T_i = 22\,^\circ\mathrm{C}, \quad \varphi = 50\,\% \end{gathered}`,
    symbols: [{ tex: "T_d", key: "thermalbridge_Td", unit: "°C" }, ...AIR],
  },
  face: {
    tex: String.raw`\begin{gathered} T_s = T_i - U R_i\,(T_i - T_e) \\ {} = 20 - \frac{0.13}{1.64} \cdot 25 \end{gathered}`,
    symbols: [
      { tex: "T_s", key: "thermalbridge_Ts", unit: "°C" },
      { tex: "U", key: "thermalbridge_U", unit: "W/(m²·K)" },
      { tex: "R_i", key: "thermalbridge_Ri", unit: "m²·K/W" },
      ...AIRS,
    ],
  },
  plain: {
    tex: String.raw`\begin{gathered} P = U A\,(T_i - T_e) \\ {} = \frac{2.5 \cdot 25}{2.89}\ \text{W} \end{gathered}`,
    symbols: [
      { tex: "P", key: "thermalbridge_P", unit: "W" },
      { tex: "U", key: "thermalbridge_U", unit: "W/(m²·K)" },
      { tex: "A", key: "thermalbridge_A", unit: "m²" },
      ...AIRS,
    ],
  },
  strips: {
    tex: String.raw`\begin{gathered} P = (U_1 A_1 + U_2 A_2)\,(T_i - T_e) \\ {} = \left(\frac{0.01}{0.176} + \frac{2.49}{2.89}\right) \cdot 25\ \text{W} \end{gathered}`,
    symbols: [
      { tex: "P", key: "thermalbridge_P", unit: "W" },
      { tex: "U_1, A_1", key: "thermalbridge_UA1", unit: "W/(m²·K), m²" },
      { tex: "U_2, A_2", key: "thermalbridge_UA2", unit: "W/(m²·K), m²" },
      ...AIRS,
    ],
  },
});
