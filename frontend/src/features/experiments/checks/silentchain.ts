import { exhibitChecks } from "../check-types";
import cases from "./silentchain.json";

const BEAT = { tex: "f", key: "silentchain_f", unit: "Hz" };
const SPRING = { tex: "k", key: "silentchain_k", unit: "N/m" };
const LIGHT = { tex: "m_L", key: "silentchain_mL", unit: "kg" };
const HEAVY = { tex: "m_S", key: "silentchain_mS", unit: "kg" };

export const CHECKS = exhibitChecks(cases, {
  low_end: {
    tex: String.raw`\begin{gathered} f = \frac{1}{2\pi}\sqrt{\frac{2k}{m_S}} \\[4pt] k = 20\ \text{N/m} \\ m_S = 0.15\ \text{kg} \end{gathered}`,
    symbols: [BEAT, SPRING, HEAVY],
  },
  high_start: {
    tex: String.raw`\begin{gathered} f = \frac{1}{2\pi}\sqrt{\frac{2k}{m_L}} \\[4pt] k = 20\ \text{N/m} \\ m_L = 0.05\ \text{kg} \end{gathered}`,
    symbols: [BEAT, SPRING, LIGHT],
  },
  top: {
    tex: String.raw`\begin{gathered} f = \frac{1}{2\pi}\sqrt{\frac{2k}{m_r}} \\[4pt] m_r = \frac{m_L\,m_S}{m_L + m_S} \\[4pt] = 0.0375\ \text{kg} \end{gathered}`,
    symbols: [BEAT, SPRING, { tex: "m_r", key: "silentchain_mr", unit: "kg" }, LIGHT, HEAVY],
  },
  middle: {
    tex: String.raw`q = \frac{m_L}{m_S} = \frac{0.05\ \text{kg}}{0.15\ \text{kg}}`,
    symbols: [{ tex: "q", key: "silentchain_q" }, LIGHT, HEAVY],
  },
  equal: {
    tex: String.raw`\begin{gathered} f = \frac{1}{2\pi}\sqrt{\frac{4k}{m}} \\[4pt] k = 20\ \text{N/m} \\ m = 0.1\ \text{kg} \end{gathered}`,
    symbols: [BEAT, SPRING, { tex: "m", key: "silentchain_m", unit: "kg" }],
  },
  lag: {
    tex: String.raw`\begin{gathered} (2\pi f)^2 = k\,(A - W) \\[4pt] A = \frac{1}{m_L} + \frac{1}{m_S} \\[4pt] W = \sqrt{A^2 - \frac{4\sin^2(\varphi/2)}{m_L\,m_S}} \end{gathered}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "silentchain_phi", unit: "°" },
      BEAT,
      SPRING,
      { tex: "A, W", key: "silentchain_AW", unit: "1/kg" },
      LIGHT,
      HEAVY,
    ],
  },
});
