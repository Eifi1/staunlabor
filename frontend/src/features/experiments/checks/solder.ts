import { exhibitChecks } from "../check-types";
import cases from "./solder.json";

export const CHECKS = exhibitChecks(cases, {
  lowest: {
    tex: String.raw`T_E = 183\,^\circ\mathrm{C}`,
    symbols: [{ tex: "T_E", key: "solder_TE", unit: "°C" }],
  },
  crystals: {
    tex: String.raw`c_K = 18.91\,\%`,
    symbols: [{ tex: "c_K", key: "solder_cK", unit: "%" }],
  },
  sixty: {
    tex: String.raw`c = 60\,\%, \qquad T_S = 188\,^\circ\mathrm{C}`,
    symbols: [
      { tex: "c", key: "solder_c", unit: "%" },
      { tex: "T_S", key: "solder_TS", unit: "°C" },
    ],
  },
  lever: {
    tex: String.raw`\begin{gathered} m_S = m\,\frac{c - c_K}{c_S - c_K} \\ {} = 100\ \text{g} \cdot \frac{40 - 18.91}{62.13 - 18.91} \end{gathered}`,
    symbols: [
      { tex: "m_S", key: "solder_mS", unit: "g" },
      { tex: "m", key: "solder_m", unit: "g" },
      { tex: "c", key: "solder_c", unit: "%" },
      { tex: "c_K", key: "solder_cK", unit: "%" },
      { tex: "c_S", key: "solder_cS", unit: "%" },
    ],
  },
  halt: {
    tex: String.raw`\begin{gathered} \Delta t = \frac{m\,h}{K\,(T_m - T_R)} \\ {} = \frac{100 \cdot 59.2}{0.1 \cdot (231.93 - 25)}\ \text{s} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "solder_dt", unit: "s" },
      { tex: "m", key: "solder_m", unit: "g" },
      { tex: "h", key: "solder_h", unit: "J/g" },
      { tex: "K", key: "solder_K", unit: "W/K" },
      { tex: "T_m", key: "solder_Tm", unit: "°C" },
      { tex: "T_R", key: "solder_TR", unit: "°C" },
    ],
  },
  ideal: {
    tex: String.raw`\begin{gathered} x_{\mathrm{Sn}} + x_{\mathrm{Pb}} = 1 \\ x_i = e^{-\frac{\Delta H_i}{R}\left(\frac{1}{T} - \frac{1}{T_i}\right)} \end{gathered}`,
    symbols: [
      { tex: "x_i", key: "solder_xi" },
      { tex: String.raw`\Delta H_i`, key: "solder_dHi", unit: "J/mol" },
      { tex: "T_i", key: "solder_Ti", unit: "K" },
      { tex: "T", key: "solder_T", unit: "K" },
      { tex: "R", key: "solder_R", unit: "J/(mol·K)" },
    ],
  },
});
