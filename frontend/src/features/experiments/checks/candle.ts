import { exhibitChecks } from "../check-types";
import cases from "./candle.json";

export const CHECKS = exhibitChecks(cases, {
  co2: {
    tex: String.raw`\begin{gathered} m_{\mathrm{CO_2}} = \frac{m}{M_w} \cdot 25\,M_{\mathrm{CO_2}} \\ = 19.65\,\mathrm{g} \end{gathered}`,
    symbols: [
      { tex: String.raw`m_{\mathrm{CO_2}}`, key: "candle_mc", unit: "g" },
      { tex: "m", key: "candle_m", unit: "g" },
      { tex: "M_w", key: "candle_Mw", unit: "g/mol" },
      { tex: String.raw`M_{\mathrm{CO_2}}`, key: "candle_Mc", unit: "g/mol" },
    ],
  },
  faraday: {
    tex: String.raw`\frac{m_{\mathrm{CO_2}}}{m_{\mathrm{C}}} = \frac{6 + 16}{6} = 3.667`,
    symbols: [
      { tex: String.raw`m_{\mathrm{CO_2}}`, key: "candle_mc", unit: "g" },
      { tex: String.raw`m_{\mathrm{C}}`, key: "candle_mC", unit: "g" },
    ],
  },
  gain: {
    tex: String.raw`\begin{gathered} \Delta = m_{\mathrm{O_2}} = \frac{m}{M_w} \cdot 38\,M_{\mathrm{O_2}} \\ = 21.72\,\mathrm{g} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "candle_D", unit: "g" },
      { tex: String.raw`m_{\mathrm{O_2}}`, key: "candle_mo", unit: "g" },
      { tex: "m", key: "candle_m", unit: "g" },
      { tex: "M_w", key: "candle_Mw", unit: "g/mol" },
      { tex: String.raw`M_{\mathrm{O_2}}`, key: "candle_Mo", unit: "g/mol" },
    ],
  },
  heat: {
    tex: String.raw`P = r\,h = \frac{0.105\,\mathrm{g}}{60\,\mathrm{s}} \cdot 43.8\,\frac{\mathrm{kJ}}{\mathrm{g}}`,
    symbols: [
      { tex: "P", key: "candle_P", unit: "W" },
      { tex: "r", key: "candle_r", unit: "g/s" },
      { tex: "h", key: "candle_h", unit: "kJ/g" },
    ],
  },
  stearin: {
    tex: String.raw`\begin{gathered} P = r \bigg(\frac{H}{M_w} \\ {} - w_{\mathrm{H}} \cdot \frac{46.5 - 43.3}{0.1477}\bigg) \end{gathered}`,
    symbols: [
      { tex: "P", key: "candle_P", unit: "W" },
      { tex: "r", key: "candle_r", unit: "g/s" },
      { tex: "H", key: "candle_H", unit: "kJ/mol" },
      { tex: "M_w", key: "candle_Mw", unit: "g/mol" },
      { tex: String.raw`w_{\mathrm{H}}`, key: "candle_wH" },
    ],
  },
  beaker: {
    tex: String.raw`t_\mathrm{out} \approx 13\,\mathrm{s}`,
    symbols: [{ tex: String.raw`t_\mathrm{out}`, key: "candle_t", unit: "s" }],
  },
});
