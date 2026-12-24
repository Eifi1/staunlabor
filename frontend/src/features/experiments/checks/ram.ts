import { exhibitChecks } from "../check-types";
import cases from "./ram.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  hammer: {
    tex: String.raw`c = \frac{1}{\sqrt{\rho/K + D\,\rho/(e\,E)}}, \qquad \Delta h = \frac{c\,V_c}{g}`,
    symbols: [
      { tex: "c", key: "ram_c", unit: "m/s" },
      { tex: String.raw`\rho`, key: "ram_rho", unit: "kg/m³" },
      { tex: "K", key: "ram_K", unit: "Pa" },
      { tex: "D", key: "ram_D", unit: "m" },
      { tex: "e", key: "ram_e", unit: "m" },
      { tex: "E", key: "ram_E", unit: "Pa" },
      { tex: String.raw`\Delta h`, key: "ram_dh", unit: "m" },
      { tex: "V_c", key: "ram_Vc", unit: "m/s" },
      G,
    ],
  },
  waves: {
    tex: String.raw`H_P = \tfrac{1}{2}\left(H_A + H_B + \tfrac{c}{g}(V_A - V_B)\right), \quad V_P = \tfrac{1}{2}\left(V_A + V_B + \tfrac{g}{c}(H_A - H_B)\right); \qquad H(0) = H_s, \ H(L) = H_d; \qquad q = A \sum V(L)\,\Delta t`,
    symbols: [
      { tex: "H_P, H_A, H_B", key: "ram_H", unit: "m" },
      { tex: "V_P, V_A, V_B", key: "ram_V", unit: "m/s" },
      { tex: "c", key: "ram_c", unit: "m/s" },
      G,
      { tex: "H_s, H_d", key: "ram_Hsd", unit: "m" },
      { tex: "L", key: "ram_L", unit: "m" },
      { tex: "q", key: "ram_q", unit: "m³" },
      { tex: "A", key: "ram_A", unit: "m²" },
      { tex: String.raw`\Delta t`, key: "ram_dt", unit: "s" },
    ],
  },
  rise: {
    tex: String.raw`L\,\frac{\mathrm{d}V}{\mathrm{d}t} = g\,H_s - \frac{f\,L}{2\,D}\,V\,|V|, \qquad V(0) = -|u|, \quad V(T_a) = V_c, \qquad u = V_c - 2k\,\frac{g\,(H_d - H_s)}{c}`,
    symbols: [
      { tex: "L", key: "ram_L", unit: "m" },
      { tex: "V", key: "ram_V", unit: "m/s" },
      { tex: "t, T_a", key: "ram_t", unit: "s" },
      G,
      { tex: "H_s, H_d", key: "ram_Hsd", unit: "m" },
      { tex: "f", key: "ram_f" },
      { tex: "D", key: "ram_D", unit: "m" },
      { tex: "u", key: "ram_u", unit: "m/s" },
      { tex: "V_c", key: "ram_Vc", unit: "m/s" },
      { tex: "k", key: "ram_k" },
      { tex: "c", key: "ram_c", unit: "m/s" },
    ],
  },
  period: {
    tex: String.raw`T = T_a + T_r, \qquad T_r = k\,\frac{2L}{c}`,
    symbols: [
      { tex: "T", key: "ram_T", unit: "s" },
      { tex: "T_a, T_r", key: "ram_Tar", unit: "s" },
      { tex: "k", key: "ram_k" },
      { tex: "L", key: "ram_L", unit: "m" },
      { tex: "c", key: "ram_c", unit: "m/s" },
    ],
  },
  montgolfier: {
    tex: String.raw`t = \frac{L\,V_c}{g\,h}, \qquad \ell = \tfrac{1}{2}\,V_c\,t = \frac{L\,V_c^2}{2\,g\,h}; \qquad 1\ \text{pied} = \tfrac{4500}{13\,853}\ \text{m} = 144\ \text{lignes}`,
    symbols: [
      { tex: "t", key: "ram_topen", unit: "s" },
      { tex: "L", key: "ram_L", unit: "m" },
      { tex: "V_c", key: "ram_Vc", unit: "m/s" },
      G,
      { tex: "h", key: "ram_h", unit: "m" },
      { tex: String.raw`\ell`, key: "ram_ell", unit: "m" },
    ],
  },
  wikipedia: {
    tex: String.raw`\frac{q}{q + Q} = \eta\,\frac{H_s}{H_d} = 0.70 \cdot \frac{2\ \text{m}}{10\ \text{m}} = 0.14`,
    symbols: [
      { tex: "q", key: "ram_q", unit: "m³" },
      { tex: "Q", key: "ram_Q", unit: "m³" },
      { tex: String.raw`\eta`, key: "ram_eta" },
      { tex: "H_s, H_d", key: "ram_Hsd", unit: "m" },
    ],
  },
});
