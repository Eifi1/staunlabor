import { exhibitChecks } from "../check-types";
import cases from "./quicksand.json";

export const CHECKS = exhibitChecks(cases, {
  density: {
    tex: String.raw`\begin{aligned} \rho &= \frac{G + e}{1 + e}\,\rho_w \\ &= \frac{2.65 + 2/3}{1 + 2/3}\,\rho_w \end{aligned}`,
    symbols: [
      { tex: String.raw`\rho`, key: "quicksand_rho", unit: "kg/m³" },
      { tex: "G", key: "quicksand_G" },
      { tex: "e", key: "quicksand_e" },
      { tex: String.raw`\rho_w`, key: "quicksand_rhow", unit: "kg/m³" },
    ],
  },
  critical: {
    tex: String.raw`\begin{aligned} i_c &= c\,\frac{\rho_s - \rho_w}{\rho_w} \\ &= 0.39 \cdot \frac{2600 - 1000}{1000} \end{aligned}`,
    symbols: [
      { tex: "i_c", key: "quicksand_ic" },
      { tex: "c", key: "quicksand_c" },
      { tex: String.raw`\rho_s`, key: "quicksand_rhos", unit: "kg/m³" },
      { tex: String.raw`\rho_w`, key: "quicksand_rhow", unit: "kg/m³" },
    ],
  },
  half: {
    tex: String.raw`f = \frac{\rho_b}{\rho} = \frac{1000}{2000}`,
    symbols: [
      { tex: "f", key: "quicksand_f" },
      { tex: String.raw`\rho_b`, key: "quicksand_rhob", unit: "kg/m³" },
      { tex: String.raw`\rho`, key: "quicksand_rho", unit: "kg/m³" },
    ],
  },
  water: {
    tex: String.raw`f = \frac{\rho_b}{\rho_w} = \frac{99}{100}`,
    symbols: [
      { tex: "f", key: "quicksand_f" },
      { tex: String.raw`\rho_b`, key: "quicksand_rhob", unit: "kg/m³" },
      { tex: String.raw`\rho_w`, key: "quicksand_rhow", unit: "kg/m³" },
    ],
  },
  waist: {
    tex: String.raw`\begin{aligned} t &= l_1 + l_2 + l_3 \\ &\quad + l_4\,\frac{f - (a_1 + a_2 + a_3)}{a_4} \end{aligned}`,
    symbols: [
      { tex: "t", key: "quicksand_t", unit: "m" },
      { tex: String.raw`l_1, l_2, l_3, l_4`, key: "quicksand_l", unit: "m" },
      { tex: String.raw`a_1, a_2, a_3, a_4`, key: "quicksand_a" },
      { tex: "f", key: "quicksand_f" },
    ],
  },
  load: {
    tex: String.raw`\begin{aligned} m_{\max} &= \rho\,V - m \\ &= 1990 \cdot 0.073 - 73 \end{aligned}`,
    symbols: [
      { tex: String.raw`m_{\max}`, key: "quicksand_mmax", unit: "kg" },
      { tex: String.raw`\rho`, key: "quicksand_rho", unit: "kg/m³" },
      { tex: "V", key: "quicksand_V", unit: "m³" },
      { tex: "m", key: "quicksand_m", unit: "kg" },
    ],
  },
});
