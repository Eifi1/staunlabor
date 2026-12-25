import { exhibitChecks } from "../check-types";
import cases from "./fogmirror.json";

const TD = { tex: "T_d", key: "fogmirror_Td", unit: "°C" };
const GAMMA = { tex: String.raw`\gamma`, key: "fogmirror_gamma" };
const T_GLASS = { tex: "T", key: "fogmirror_T", unit: "°C" };
const T_ROOM = { tex: "T_R", key: "fogmirror_TR", unit: "°C" };
const TIME = { tex: "t", key: "fogmirror_t", unit: "s" };
const CAPACITY = { tex: "C", key: "fogmirror_C", unit: "J/(m²·K)" };
const BY_AIR = { tex: "h", key: "fogmirror_h", unit: "W/(m²·K)" };
const BY_RADIATION = { tex: "h_s", key: "fogmirror_hs", unit: "W/(m²·K)" };
const SETTLES = { tex: "j", key: "fogmirror_j", unit: "kg/(m²·s)" };

export const CHECKS = exhibitChecks(cases, {
  warm: {
    tex: String.raw`\begin{gathered} \gamma = \ln \varphi + \frac{17.625\,T_R}{243.04 + T_R} \\ T_d = \frac{243.04\,\gamma}{17.625 - \gamma} \end{gathered}`,
    symbols: [TD, GAMMA, { tex: String.raw`\varphi`, key: "fogmirror_phi" }, T_ROOM],
  },
  cool: {
    tex: String.raw`\begin{gathered} \gamma = \ln 0.40 + \frac{17.625 \cdot 18}{243.04 + 18} \\ T_d = \frac{243.04\,\gamma}{17.625 - \gamma} \end{gathered}`,
    symbols: [TD, GAMMA],
  },
  aired: {
    tex: String.raw`\varphi_N = \frac{\rho_A}{\rho_S}\,\frac{T_A}{T_R}`,
    symbols: [
      { tex: String.raw`\varphi_N`, key: "fogmirror_phiN" },
      { tex: String.raw`\rho_A`, key: "fogmirror_rhoA", unit: "g/m³" },
      { tex: String.raw`\rho_S`, key: "fogmirror_rhoS", unit: "g/m³" },
      { tex: "T_A", key: "fogmirror_TAk", unit: "K" },
      { tex: "T_R", key: "fogmirror_TRk", unit: "K" },
    ],
  },
  warming: {
    tex: String.raw`\begin{gathered} T = T_R\left(1 - e^{-t/\tau}\right), \\ \tau = \frac{C}{h + h_s} \end{gathered}`,
    symbols: [
      T_GLASS,
      T_ROOM,
      TIME,
      { tex: String.raw`\tau`, key: "fogmirror_tau", unit: "s" },
      CAPACITY,
      BY_AIR,
      BY_RADIATION,
    ],
  },
  film: {
    tex: String.raw`\begin{gathered} m_{\max} = \int_0^{t_T} j\,\mathrm{d}t \\ j = \frac{h}{c_p}\,\big(w - w_s(T)\big) \end{gathered}`,
    symbols: [
      { tex: String.raw`m_{\max}`, key: "fogmirror_mmax", unit: "kg/m²" },
      { tex: "t_T", key: "fogmirror_tT", unit: "s" },
      TIME,
      SETTLES,
      BY_AIR,
      { tex: "c_p", key: "fogmirror_cp", unit: "J/(kg·K)" },
      { tex: "w", key: "fogmirror_w", unit: "kg/kg" },
      { tex: "w_s", key: "fogmirror_ws", unit: "kg/kg" },
      T_GLASS,
    ],
  },
  gone: {
    tex: String.raw`\begin{gathered} \int_0^{t_K} j\,\mathrm{d}t = 0 \\ \begin{aligned} C\,\frac{\mathrm{d}T}{\mathrm{d}t} ={} & (h + h_s)(T_R - T) \\ & + L\,j \end{aligned} \end{gathered}`,
    symbols: [
      { tex: "t_K", key: "fogmirror_tg", unit: "s" },
      SETTLES,
      TIME,
      CAPACITY,
      T_GLASS,
      BY_AIR,
      BY_RADIATION,
      T_ROOM,
      { tex: "L", key: "fogmirror_L", unit: "J/kg" },
    ],
  },
});
