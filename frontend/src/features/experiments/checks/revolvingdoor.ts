import { exhibitChecks } from "../check-types";
import cases from "./revolvingdoor.json";

export const CHECKS = exhibitChecks(cases, {
  open: {
    tex: String.raw`\begin{gathered} q = \frac{C_d}{3}\,A\,\sqrt{g' H} \\ C_d = 0.6, \quad A = 1.8\ \text{m}^2 \end{gathered}`,
    symbols: [
      { tex: "q", key: "revolvingdoor_q", unit: "m³/s" },
      { tex: "C_d", key: "revolvingdoor_Cd" },
      { tex: "A", key: "revolvingdoor_A", unit: "m²" },
      { tex: "g'", key: "revolvingdoor_gp", unit: "m/s²" },
      { tex: "H", key: "revolvingdoor_H", unit: "m" },
    ],
  },
  passage: {
    tex: String.raw`\begin{gathered} V = Q\left(t_h + \frac{2 t_o}{\pi} + \frac{2 t_c}{\pi}\right) \\ t_h = 0.5\ \text{s}, \quad t_o = t_c = 3.7\ \text{s} \end{gathered}`,
    symbols: [
      { tex: "V", key: "revolvingdoor_V", unit: "m³" },
      { tex: "Q", key: "revolvingdoor_q", unit: "m³/s" },
      { tex: "t_h", key: "revolvingdoor_th", unit: "s" },
      { tex: "t_o", key: "revolvingdoor_to", unit: "s" },
      { tex: "t_c", key: "revolvingdoor_tc", unit: "s" },
    ],
  },
  stairwell: {
    tex: String.raw`\begin{gathered} C W \int_0^H v(y)\,dy \\ = C A_t \sqrt{2 g' (Z - z)} \\ Z = 20\ \text{m} \end{gathered}`,
    symbols: [
      { tex: "C", key: "revolvingdoor_Cd" },
      { tex: "W", key: "revolvingdoor_W", unit: "m" },
      { tex: "H", key: "revolvingdoor_H", unit: "m" },
      { tex: "v(y)", key: "revolvingdoor_v", unit: "m/s" },
      { tex: "A_t", key: "revolvingdoor_At", unit: "m²" },
      { tex: "g'", key: "revolvingdoor_gp", unit: "m/s²" },
      { tex: "Z", key: "revolvingdoor_Z", unit: "m" },
      { tex: "z", key: "revolvingdoor_z", unit: "m" },
    ],
  },
  measured: {
    tex: String.raw`\begin{gathered} \dot V = 60\,\text{s} \cdot 306\ \text{L/s} \\ \Delta T = 22.2\ \text{K} \end{gathered}`,
    symbols: [
      { tex: String.raw`\dot V`, key: "revolvingdoor_Vdot", unit: "m³/min" },
      { tex: String.raw`\Delta T`, key: "revolvingdoor_dT", unit: "K" },
    ],
  },
  capacity: {
    tex: String.raw`N = \frac{1200\ \text{1/h}}{60\ \text{min/h}}`,
    symbols: [{ tex: "N", key: "revolvingdoor_N", unit: "1/min" }],
  },
  heat: {
    tex: String.raw`\begin{gathered} P = \frac{p}{R\,T_a}\,c_p\,\Delta T\,\dot V \\ \dot V = 5 \cdot V / 60\ \text{s} \end{gathered}`,
    symbols: [
      { tex: "P", key: "revolvingdoor_P", unit: "W" },
      { tex: "p", key: "revolvingdoor_p", unit: "Pa" },
      { tex: "R", key: "revolvingdoor_R", unit: "J/(kg·K)" },
      { tex: "T_a", key: "revolvingdoor_Ta", unit: "K" },
      { tex: "c_p", key: "revolvingdoor_cp", unit: "J/(kg·K)" },
      { tex: String.raw`\Delta T`, key: "revolvingdoor_dT", unit: "K" },
      { tex: String.raw`\dot V`, key: "revolvingdoor_Vsec", unit: "m³/s" },
      { tex: "V", key: "revolvingdoor_V", unit: "m³" },
    ],
  },
});
