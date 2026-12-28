import { exhibitChecks } from "../check-types";
import cases from "./lavalamp.json";

const T = { tex: "T", key: "lavalamp_T", unit: "°C" };
const T_0 = { tex: "T_0", key: "lavalamp_T0", unit: "°C" };
const rho = { tex: String.raw`\varrho`, key: "lavalamp_rho", unit: "kg/m³" };
const rhoW = { tex: String.raw`\varrho_{\mathrm{w}}`, key: "lavalamp_rhoW", unit: "kg/m³" };
const rhoL = { tex: String.raw`\varrho_{\mathrm{l}}`, key: "lavalamp_rhoL", unit: "kg/m³" };
const rhoS = { tex: String.raw`\varrho_{\mathrm{s}}`, key: "lavalamp_rhoS", unit: "kg/m³" };
const h = { tex: "h", key: "lavalamp_h" };
const EVEN = String.raw`\varrho(T_0) = \varrho_{\mathrm{w}}(T_0)`;
const MIX = String.raw`\frac{1}{\varrho} = \frac{1 - h}{\varrho_{\mathrm{l}}} + \frac{h}{\varrho_{\mathrm{s}}}`;

export const CHECKS = exhibitChecks(cases, {
  works: { tex: EVEN, symbols: [T_0, rho, rhoW] },
  water: {
    tex: String.raw`\beta = -\frac{1}{\varrho_{\mathrm{w}}}\frac{d\varrho_{\mathrm{w}}}{dT}`,
    symbols: [{ tex: String.raw`\beta`, key: "lavalamp_beta", unit: "1/K" }, rhoW, T],
  },
  heavy: { tex: String.raw`\frac{\varrho_{\mathrm{s}}}{\varrho_{\mathrm{w}}}`, symbols: [rhoS, rhoW] },
  even: {
    tex: String.raw`\begin{gathered} ${EVEN} \\ ${MIX} \end{gathered}`,
    symbols: [T_0, rho, rhoW, h, rhoL, rhoS],
  },
  lighter: {
    tex: String.raw`\begin{gathered} \varrho_{\mathrm{w}} - \varrho \\ ${MIX} \end{gathered}`,
    symbols: [rhoW, rho, h, rhoL, rhoS],
  },
  round: {
    tex: String.raw`\begin{gathered} \frac{dT}{dt} = \frac{T_{\mathrm{w}} - T}{\tau} \\ \left(\varrho + \tfrac{1}{2}\varrho_{\mathrm{w}}\right) V \frac{dv}{dt} = F - W \end{gathered}`,
    symbols: [
      T,
      { tex: "t", key: "lavalamp_t", unit: "s" },
      { tex: String.raw`T_{\mathrm{w}}`, key: "lavalamp_Tw", unit: "°C" },
      { tex: String.raw`\tau`, key: "lavalamp_tau", unit: "s" },
      rho,
      rhoW,
      { tex: "V", key: "lavalamp_V", unit: "m³" },
      { tex: "v", key: "lavalamp_v", unit: "m/s" },
      { tex: "F", key: "lavalamp_F", unit: "N" },
      { tex: "W", key: "lavalamp_W", unit: "N" },
    ],
  },
});
