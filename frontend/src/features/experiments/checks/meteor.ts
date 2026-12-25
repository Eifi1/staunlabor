import { exhibitChecks } from "../check-types";
import cases from "./meteor.json";

export const CHECKS = exhibitChecks(cases, {
  end: {
    tex: String.raw`\begin{aligned} h &= H\,\ln(2\alpha\beta) \\ &= 7160 \cdot \ln(2 \cdot 5225 \cdot 58.0) \end{aligned}`,
    symbols: [
      { tex: "h", key: "meteor_h", unit: "m" },
      { tex: "H", key: "meteor_H", unit: "m" },
      { tex: String.raw`\alpha`, key: "meteor_alpha" },
      { tex: String.raw`\beta`, key: "meteor_beta" },
    ],
  },
  kept: {
    tex: String.raw`\begin{aligned} \frac{m}{m_0} &= e^{-\sigma\,(V^2 - v^2)/2} \\ &= e^{-0.014\,(15^2 - 3^2)/2} \end{aligned}`,
    symbols: [
      { tex: "m/m_0", key: "meteor_left" },
      { tex: String.raw`\sigma`, key: "meteor_sigma", unit: "s²/km²" },
      { tex: "V", key: "meteor_V", unit: "km/s" },
      { tex: "v", key: "meteor_v", unit: "km/s" },
    ],
  },
  brightest: {
    tex: String.raw`\begin{aligned} I &\sim s^2\,(1 - s) \ \Rightarrow\ s = \tfrac23 \\ \frac{m}{m_0} &= s^3 = \frac{8}{27} \end{aligned}`,
    symbols: [
      { tex: "I", key: "meteor_I", unit: "W" },
      { tex: "s", key: "meteor_s" },
      { tex: "m/m_0", key: "meteor_left" },
    ],
  },
  light: {
    tex: String.raw`I = \tau \cdot \frac{4}{9}\,\frac{m_0\,V \sin\gamma}{H} \cdot \frac{V^2}{2}`,
    symbols: [
      { tex: "I", key: "meteor_I", unit: "W" },
      { tex: String.raw`\tau`, key: "meteor_tau" },
      { tex: "m_0", key: "meteor_m0", unit: "kg" },
      { tex: "V", key: "meteor_V", unit: "m/s" },
      { tex: String.raw`\gamma`, key: "meteor_gamma", unit: "°" },
      { tex: "H", key: "meteor_H", unit: "m" },
    ],
  },
  tnt: {
    tex: String.raw`n = \frac{V^2/2}{q} = \frac{59\,000^2/2}{4.184 \cdot 10^6}`,
    symbols: [
      { tex: "n", key: "meteor_n" },
      { tex: "V", key: "meteor_V", unit: "m/s" },
      { tex: "q", key: "meteor_q", unit: "J/kg" },
    ],
  },
  height: {
    tex: String.raw`h = \frac{76 + 100}{2}\ \text{km} \pm 12\ \text{km}`,
    symbols: [{ tex: "h", key: "meteor_hpeak", unit: "km" }],
  },
});
