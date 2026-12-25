import { exhibitChecks } from "../check-types";
import cases from "./wetbulb.json";

export const CHECKS = exhibitChecks(cases, {
  wet: {
    tex: String.raw`r(p) = r\big(p_{\text{sat}}(T_w)\big) - \beta\,(T - T_w)`,
    symbols: [
      { tex: "r", key: "wetbulb_r", unit: "g/kg" },
      { tex: "p", key: "wetbulb_p", unit: "kPa" },
      { tex: String.raw`p_{\text{sat}}`, key: "wetbulb_psat", unit: "kPa" },
      { tex: "T_w", key: "wetbulb_Tw", unit: "°C" },
      { tex: String.raw`\beta`, key: "wetbulb_beta", unit: "g/(kg·K)" },
      { tex: "T", key: "wetbulb_T", unit: "°C" },
    ],
  },
  most: {
    tex: String.raw`E_{\max} = \frac{A\,(p_s - p)}{R}`,
    symbols: [
      { tex: String.raw`E_{\max}`, key: "wetbulb_Emax", unit: "W" },
      { tex: "A", key: "wetbulb_A", unit: "m²" },
      { tex: "p_s", key: "wetbulb_ps", unit: "kPa" },
      { tex: "p", key: "wetbulb_p", unit: "kPa" },
      { tex: "R", key: "wetbulb_R", unit: "m²·kPa/W" },
    ],
  },
  limit: {
    tex: String.raw`\varphi_{\max} = \frac{p_s - Q\,R/A}{p_{\text{sat}}(T)}`,
    symbols: [
      { tex: String.raw`\varphi_{\max}`, key: "wetbulb_phi" },
      { tex: "p_s", key: "wetbulb_ps", unit: "kPa" },
      { tex: "Q", key: "wetbulb_Q", unit: "W" },
      { tex: "R", key: "wetbulb_R", unit: "m²·kPa/W" },
      { tex: "A", key: "wetbulb_A", unit: "m²" },
      { tex: String.raw`p_{\text{sat}}`, key: "wetbulb_psat", unit: "kPa" },
      { tex: "T", key: "wetbulb_T", unit: "°C" },
    ],
  },
  share: {
    tex: String.raw`\varphi_{\max} = 1 - \frac{M\,R}{A\,p_s}`,
    symbols: [
      { tex: String.raw`\varphi_{\max}`, key: "wetbulb_phi" },
      { tex: "M", key: "wetbulb_M", unit: "W" },
      { tex: "R", key: "wetbulb_R", unit: "m²·kPa/W" },
      { tex: "A", key: "wetbulb_A", unit: "m²" },
      { tex: "p_s", key: "wetbulb_ps", unit: "kPa" },
    ],
  },
  sweat: {
    tex: String.raw`S = \frac{1}{L}\left(M + \frac{A \cdot 10}{I}\right)`,
    symbols: [
      { tex: "S", key: "wetbulb_S", unit: "kg/s" },
      { tex: "L", key: "wetbulb_L", unit: "J/kg" },
      { tex: "M", key: "wetbulb_M", unit: "W" },
      { tex: "A", key: "wetbulb_A", unit: "m²" },
      { tex: "I", key: "wetbulb_I", unit: "m²·K/W" },
    ],
  },
  shut: {
    tex: String.raw`\frac{\Delta T_b}{\Delta t} = \frac{M}{m\,c}`,
    symbols: [
      { tex: String.raw`\Delta T_b`, key: "wetbulb_dT", unit: "K" },
      { tex: String.raw`\Delta t`, key: "wetbulb_dt", unit: "s" },
      { tex: "M", key: "wetbulb_M", unit: "W" },
      { tex: "m", key: "wetbulb_m", unit: "kg" },
      { tex: "c", key: "wetbulb_c", unit: "J/(kg·K)" },
    ],
  },
});
