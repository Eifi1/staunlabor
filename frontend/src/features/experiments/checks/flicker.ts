import { exhibitChecks } from "../check-types";
import cases from "./flicker.json";

export const CHECKS = exhibitChecks(cases, {
  slope: {
    tex: String.raw`\begin{gathered} b = 15\ \text{Hz}, \\ f_g \approx a + b\,\log_{10} I \end{gathered}`,
    symbols: [
      { tex: "b", key: "flicker_b", unit: "Hz" },
      { tex: "f_g", key: "flicker_fg", unit: "Hz" },
      { tex: "a", key: "flicker_a", unit: "Hz" },
      { tex: "I", key: "flicker_I", unit: "Td" },
    ],
  },
  retina: {
    tex: String.raw`\begin{gathered} \log_{10} I = 4.5, \\ L = 5000\ \text{cd/m}^2 \end{gathered}`,
    symbols: [
      { tex: "I", key: "flicker_I", unit: "Td" },
      { tex: "L", key: "flicker_L", unit: "cd/m²" },
    ],
  },
  projector: {
    tex: String.raw`\begin{gathered} f_g \approx 65\ \text{Hz}, \\ L = 236\ \text{cd/m}^2 \end{gathered}`,
    symbols: [
      { tex: "f_g", key: "flicker_fg", unit: "Hz" },
      { tex: "L", key: "flicker_L", unit: "cd/m²" },
    ],
  },
  hard: {
    tex: String.raw`\frac{m_1}{m} = \frac{4}{\pi}`,
    symbols: [
      { tex: "m_1", key: "flicker_m1" },
      { tex: "m", key: "flicker_m" },
    ],
  },
  mains: {
    tex: String.raw`\begin{aligned} m_1 S = {} & \tfrac{4}{\pi} \cdot \tfrac{I \cdot 10^{11.03}}{I + 10^{3.13}} \cdot \tfrac{1}{(f^2 + f_c^2)^2} \\[4pt] & \cdot \tfrac{f^2 + (0.2 f_c)^2}{f^2 + f_c^2} \cdot \tfrac{1}{f^2 + 30.9^2} \end{aligned}`,
    symbols: [
      { tex: "m_1 S", key: "flicker_ripple" },
      { tex: "I", key: "flicker_I", unit: "Td" },
      { tex: "f", key: "flicker_f", unit: "Hz" },
      { tex: "f_c", key: "flicker_fc", unit: "Hz" },
    ],
  },
  jump: {
    tex: String.raw`\Delta = \frac{v}{f} = \frac{448.95\ ^\circ\!/\text{s}}{1000\ \text{Hz}}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "flicker_delta", unit: "°" },
      { tex: "v", key: "flicker_v", unit: "°/s" },
      { tex: "f", key: "flicker_f", unit: "Hz" },
    ],
  },
});
