import { exhibitChecks } from "../check-types";
import cases from "./cupphone.json";

export const CHECKS = exhibitChecks(cases, {
  echo: {
    tex: String.raw`t = \frac{2L}{c} = \frac{2 \cdot 60.4\ \text{m}}{3230\ \text{m/s}}`,
    symbols: [
      { tex: "t", key: "cupphone_t", unit: "s" },
      { tex: "L", key: "cupphone_L", unit: "m" },
      { tex: "c", key: "cupphone_c", unit: "m/s" },
    ],
  },
  pluck: {
    tex: String.raw`v = \sqrt{\frac{T}{\mu}} = \sqrt{\frac{0.2 \cdot 9.8}{6.4 \cdot 10^{-5}}}\ \frac{\text{m}}{\text{s}}`,
    symbols: [
      { tex: "v", key: "cupphone_v", unit: "m/s" },
      { tex: "T", key: "cupphone_T", unit: "N" },
      { tex: String.raw`\mu`, key: "cupphone_mu", unit: "kg/m" },
    ],
  },
  decay: {
    tex: String.raw`\begin{gathered} I = I_0\,e^{-a x}, \\[0.4em] a = \frac{\ln 10}{10} \cdot 0.1\ \text{m}^{-1} \end{gathered}`,
    symbols: [
      { tex: "I", key: "cupphone_I", unit: "W/m²" },
      { tex: "I_0", key: "cupphone_I0", unit: "W/m²" },
      { tex: "a", key: "cupphone_a", unit: "1/m" },
      { tex: "x", key: "cupphone_x", unit: "m" },
    ],
  },
  doubling: {
    tex: String.raw`\Delta S = 20\,\log_{10}\frac{60\ \text{m}}{30\ \text{m}}`,
    symbols: [{ tex: String.raw`\Delta S`, key: "cupphone_dS", unit: "dB" }],
  },
  sag: {
    tex: String.raw`d = \frac{\mu\,g}{2\,T}\left(\frac{L}{2}\right)^2`,
    symbols: [
      { tex: "d", key: "cupphone_d", unit: "m" },
      { tex: String.raw`\mu`, key: "cupphone_mu", unit: "kg/m" },
      { tex: "g", key: "cupphone_g", unit: "m/s²" },
      { tex: "T", key: "cupphone_T", unit: "N" },
      { tex: "L", key: "cupphone_L", unit: "m" },
    ],
  },
  gain: {
    tex: String.raw`\begin{aligned} G &= 20\,\log_{10}\frac{30\ \text{m}}{5\ \text{cm}} + e \\ &\quad - 0.1 \cdot 22.5\ \text{dB} \end{aligned}`,
    symbols: [
      { tex: "G", key: "cupphone_G", unit: "dB" },
      { tex: "e", key: "cupphone_e", unit: "dB" },
    ],
  },
});
