import { exhibitChecks } from "../check-types";
import cases from "./microphone.json";

export const CHECKS = exhibitChecks(cases, {
  resonance: {
    tex: String.raw`\begin{gathered} f_0 = \frac{1}{2\pi\sqrt{L\,C}} \\ L = 896\ \tfrac{\text{kg}}{\text{m}^4}, \quad C = 2.83 \cdot 10^{-13}\ \tfrac{\text{m}^5}{\text{N}} \end{gathered}`,
    symbols: [
      { tex: "f_0", key: "microphone_f0", unit: "Hz" },
      { tex: "L", key: "microphone_L", unit: "kg/m⁴" },
      { tex: "C", key: "microphone_C", unit: "m⁵/N" },
    ],
  },
  quality: {
    tex: String.raw`\begin{gathered} Q = \frac{1}{R_a}\sqrt{\frac{L}{C}} \\ R_a = 56.2 \cdot 10^{6}\ \text{N·s/m}^5 \end{gathered}`,
    symbols: [
      { tex: "Q", key: "microphone_Q" },
      { tex: "R_a", key: "microphone_Ra", unit: "N·s/m⁵" },
      { tex: "L", key: "microphone_L", unit: "kg/m⁴" },
      { tex: "C", key: "microphone_C", unit: "m⁵/N" },
    ],
  },
  sensitivity: {
    tex: String.raw`\begin{gathered} S = \frac{E_0}{D}\,\frac{C}{\pi a^2} \\ E_0 = 200\ \text{V}, \quad D = 20\ \text{µm} \\ a = 4.5\ \text{mm} \end{gathered}`,
    symbols: [
      { tex: "S", key: "microphone_S", unit: "V/Pa" },
      { tex: "E_0", key: "microphone_E0", unit: "V" },
      { tex: "D", key: "microphone_D", unit: "m" },
      { tex: "C", key: "microphone_C", unit: "m⁵/N" },
      { tex: "a", key: "microphone_a", unit: "m" },
    ],
  },
  gap: {
    tex: String.raw`\frac{e}{x} = \frac{E_0}{D} = \frac{200\ \text{V}}{20\ \text{µm}}`,
    symbols: [
      { tex: "e", key: "microphone_e", unit: "V" },
      { tex: "x", key: "microphone_x", unit: "m" },
      { tex: "E_0", key: "microphone_E0", unit: "V" },
      { tex: "D", key: "microphone_D", unit: "m" },
    ],
  },
  travel: {
    tex: String.raw`\begin{gathered} x = \sqrt2\,\frac{p\,C}{\pi a^2} \\ p = 20\ \text{µPa} \cdot 10^{60/20} \end{gathered}`,
    symbols: [
      { tex: "x", key: "microphone_x", unit: "m" },
      { tex: "p", key: "microphone_p", unit: "Pa" },
      { tex: "C", key: "microphone_C", unit: "m⁵/N" },
      { tex: "a", key: "microphone_a", unit: "m" },
    ],
  },
  hiss: {
    tex: String.raw`\begin{gathered} p_n = \sqrt{4\,k\,T\,R_a\,\Delta f} \\ L_n = 20\,\log_{10}\frac{p_n}{20\ \text{µPa}} \end{gathered}`,
    symbols: [
      { tex: "p_n", key: "microphone_pn", unit: "Pa" },
      { tex: "k", key: "microphone_k", unit: "J/K" },
      { tex: "T", key: "microphone_T", unit: "K" },
      { tex: "R_a", key: "microphone_Ra", unit: "N·s/m⁵" },
      { tex: String.raw`\Delta f`, key: "microphone_df", unit: "Hz" },
      { tex: "L_n", key: "microphone_Ln", unit: "dB" },
    ],
  },
});
