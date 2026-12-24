import { exhibitChecks } from "../check-types";
import cases from "./bat.json";

export const CHECKS = exhibitChecks(cases, {
  near: {
    tex: String.raw`t = \frac{2\,d}{c}`,
    symbols: [
      { tex: "t", key: "bat_t", unit: "ms" },
      { tex: "d", key: "bat_d", unit: "m" },
      { tex: "c", key: "bat_c", unit: "m/s" },
    ],
  },
  pause: {
    tex: String.raw`d_{\text{P}} = \frac{c\,T}{2}`,
    symbols: [
      { tex: String.raw`d_{\text{P}}`, key: "bat_dP", unit: "m" },
      { tex: "c", key: "bat_c", unit: "m/s" },
      { tex: "T", key: "bat_T", unit: "s" },
    ],
  },
  range: {
    tex: String.raw`L_0 + S - 2\,V(d) = L_{\min}`,
    symbols: [
      { tex: "L_0", key: "bat_L0", unit: "dB" },
      { tex: "S", key: "bat_S", unit: "dB" },
      { tex: "V", key: "bat_V", unit: "dB" },
      { tex: "d", key: "bat_d", unit: "m" },
      { tex: String.raw`L_{\min}`, key: "bat_Lmin", unit: "dB" },
    ],
  },
  shift: {
    tex: String.raw`\Delta f = 625\ \text{Hz}`,
    symbols: [{ tex: String.raw`\Delta f`, key: "bat_df", unit: "kHz" }],
  },
  ball: {
    tex: String.raw`S = 10\,\log_{10}\frac{a^2}{4} + 20`,
    symbols: [
      { tex: "S", key: "bat_S", unit: "dB" },
      { tex: "a", key: "bat_a", unit: "m" },
    ],
  },
  echo: {
    tex: String.raw`\begin{aligned} L = L_0 + S &- 40\,\log_{10}\frac{d}{d_0} \\ &- 2\,\alpha\,(d - d_0) \end{aligned}`,
    symbols: [
      { tex: "L", key: "bat_L", unit: "dB" },
      { tex: "L_0", key: "bat_L0", unit: "dB" },
      { tex: "S", key: "bat_S", unit: "dB" },
      { tex: "d", key: "bat_d", unit: "m" },
      { tex: "d_0", key: "bat_d0", unit: "m" },
      { tex: String.raw`\alpha`, key: "bat_alpha", unit: "dB/m" },
    ],
  },
});
