import { exhibitChecks } from "../check-types";
import cases from "./crown.json";

export const CHECKS = exhibitChecks(cases, {
  balance: {
    tex: String.raw`\begin{aligned} \Delta &= \varrho_W\,(V - V_G) \\ V &= 64.8\ \text{cm}^3 \\ V_G &= 51.8\ \text{cm}^3 \end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "crown_delta", unit: "g" },
      { tex: String.raw`\varrho_W`, key: "crown_rhoW", unit: "g/cm³" },
      { tex: "V", key: "crown_V", unit: "cm³" },
      { tex: "V_G", key: "crown_VG", unit: "cm³" },
    ],
  },
  level: {
    tex: String.raw`\begin{aligned} \Delta H &= \frac{V - V_G}{A} \\ A &= 314\ \text{cm}^2 \end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta H`, key: "crown_dH", unit: "mm" },
      { tex: "V", key: "crown_V", unit: "cm³" },
      { tex: "V_G", key: "crown_VG", unit: "cm³" },
      { tex: "A", key: "crown_A", unit: "cm²" },
    ],
  },
  jewellery: {
    tex: String.raw`\varrho = \varrho_W\,\frac{m}{m - m'} = 15.4\ \text{g/cm}^3`,
    symbols: [
      { tex: String.raw`\varrho`, key: "crown_rho", unit: "g/cm³" },
      { tex: String.raw`\varrho_W`, key: "crown_rhoW", unit: "g/cm³" },
      { tex: "m", key: "crown_m", unit: "g" },
      { tex: "m'", key: "crown_mw", unit: "g" },
    ],
  },
  tungsten: {
    tex: String.raw`\begin{aligned} \Delta &= \varrho_W\,m\left(\frac{1}{\varrho_M} - \frac{1}{\varrho_G}\right) \\ \varrho_M &= 19.25\ \text{g/cm}^3 \\ \varrho_G &= 19.3\ \text{g/cm}^3 \end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "crown_delta", unit: "g" },
      { tex: String.raw`\varrho_W`, key: "crown_rhoW", unit: "g/cm³" },
      { tex: "m", key: "crown_m", unit: "g" },
      { tex: String.raw`\varrho_M`, key: "crown_rhoM", unit: "g/cm³" },
      { tex: String.raw`\varrho_G`, key: "crown_rhoG", unit: "g/cm³" },
    ],
  },
  air: {
    tex: String.raw`\begin{gathered} s_S = \frac{V_L}{m\,(1/\varrho_S - 1/\varrho_G)} \\[4pt] V_L = 5\ \text{cm}^3 \end{gathered}`,
    symbols: [
      { tex: "s_S", key: "crown_sS", unit: "%" },
      { tex: "V_L", key: "crown_VL", unit: "cm³" },
      { tex: "m", key: "crown_m", unit: "g" },
      { tex: String.raw`\varrho_S`, key: "crown_rhoS", unit: "g/cm³" },
      { tex: String.raw`\varrho_G`, key: "crown_rhoG", unit: "g/cm³" },
    ],
  },
  tilt: {
    tex: String.raw`\begin{aligned} \Delta\,L\cos\varphi &= M\,h\sin\varphi \\ L &= 25\ \text{cm} \\ h &= 2.5\ \text{cm} \\ M &= 500\ \text{g} \end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "crown_delta", unit: "g" },
      { tex: "L", key: "crown_L", unit: "cm" },
      { tex: String.raw`\varphi`, key: "crown_phi", unit: "°" },
      { tex: "M", key: "crown_M", unit: "g" },
      { tex: "h", key: "crown_h", unit: "cm" },
    ],
  },
});
