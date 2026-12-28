import { exhibitChecks } from "../check-types";
import cases from "./liquidnitrogen.json";

const VG = { tex: "V_G", key: "liquidnitrogen_VG", unit: "m³" };
const h = { tex: "h", key: "liquidnitrogen_h", unit: "W/(m²·K)" };
const dT = { tex: String.raw`\Delta T`, key: "liquidnitrogen_dT", unit: "K" };
const rhoF = { tex: String.raw`\varrho_F`, key: "liquidnitrogen_rhoF", unit: "kg/m³" };
const L = { tex: "L", key: "liquidnitrogen_L", unit: "J/kg" };

/** What a kilogram of flower gives off on its way down. */
const COOLING = [
  { tex: "c_W", key: "liquidnitrogen_cW", unit: "J/(kg·K)" },
  { tex: "T_0", key: "liquidnitrogen_T0", unit: "K" },
  { tex: "T_S", key: "liquidnitrogen_TS", unit: "K" },
  { tex: "S", key: "liquidnitrogen_S", unit: "J/kg" },
  { tex: "c_E", key: "liquidnitrogen_cE", unit: "J/(kg·K)" },
  { tex: "T", key: "liquidnitrogen_T", unit: "K" },
];

export const CHECKS = exhibitChecks(cases, {
  ratio: {
    tex: String.raw`\frac{V_G}{V_F} = \frac{\varrho_F}{\varrho_G}`,
    symbols: [
      VG,
      { tex: "V_F", key: "liquidnitrogen_VF", unit: "m³" },
      rhoF,
      { tex: String.raw`\varrho_G`, key: "liquidnitrogen_rhoG", unit: "kg/m³" },
    ],
  },
  film: {
    tex: String.raw`\begin{gathered} h = C\left(\frac{Z}{N}\right)^{1/4} \\ Z = k^3\varrho_D\,g\,(\varrho_F - \varrho_D) \\ \cdot\,(L + 0.4\,c_D\,\Delta T) \\ N = X\,\mu\,\Delta T \end{gathered}`,
    symbols: [
      h,
      { tex: "C", key: "liquidnitrogen_C" },
      { tex: "Z", key: "liquidnitrogen_Z" },
      { tex: "N", key: "liquidnitrogen_N" },
      { tex: "k", key: "liquidnitrogen_k", unit: "W/(m·K)" },
      { tex: String.raw`\varrho_D`, key: "liquidnitrogen_rhoD", unit: "kg/m³" },
      { tex: "g", key: "liquidnitrogen_g", unit: "m/s²" },
      rhoF,
      L,
      { tex: "c_D", key: "liquidnitrogen_cD", unit: "J/(kg·K)" },
      dT,
      { tex: "X", key: "liquidnitrogen_X", unit: "m" },
      { tex: String.raw`\mu`, key: "liquidnitrogen_mu", unit: "Pa·s" },
    ],
  },
  ice: {
    tex: String.raw`\begin{aligned} Q ={}& c_W\,(T_0 - T_S) + S \\ &+ \int_{100\,\mathrm{K}}^{T_S} c_E\,dT \end{aligned}`,
    symbols: [{ tex: "Q", key: "liquidnitrogen_Q", unit: "J/kg" }, ...COOLING],
  },
  petal: {
    tex: String.raw`\varrho_W\,\frac{V}{A}\,\frac{dQ}{dt} = h\,\Delta T`,
    symbols: [
      { tex: String.raw`\varrho_W`, key: "liquidnitrogen_rhoW", unit: "kg/m³" },
      { tex: "V/A", key: "liquidnitrogen_VA", unit: "m" },
      { tex: "Q", key: "liquidnitrogen_Q", unit: "J/kg" },
      { tex: "t", key: "liquidnitrogen_t", unit: "s" },
      h,
      dT,
    ],
  },
  flower: {
    tex: String.raw`\begin{aligned} m_N\,L ={}& m\,\Big( c_W\,(T_0 - T_S) \\ &+ S + \int_{T_N}^{T_S} c_E\,dT \Big) \end{aligned}`,
    symbols: [
      { tex: "m_N", key: "liquidnitrogen_mN", unit: "kg" },
      L,
      { tex: "m", key: "liquidnitrogen_m", unit: "kg" },
      ...COOLING,
      { tex: "T_N", key: "liquidnitrogen_TN", unit: "K" },
    ],
  },
  oxygen: {
    tex: String.raw`o = 20.95\,\%\cdot e^{-V_G/V_R}`,
    symbols: [
      { tex: "o", key: "liquidnitrogen_o", unit: "%" },
      VG,
      { tex: "V_R", key: "liquidnitrogen_VR", unit: "m³" },
    ],
  },
});
