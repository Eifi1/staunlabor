import { exhibitChecks } from "../check-types";
import cases from "./collider.json";

const ENERGIES = [
  { tex: "T", key: "collider_T", unit: "GeV" },
  { tex: "mc^2", key: "collider_rest", unit: "GeV" },
];
const FREE = { tex: "W", key: "collider_W", unit: "GeV" };

export const CHECKS = exhibitChecks(cases, {
  pion: {
    tex: String.raw`\begin{aligned} T &= \frac{(m_\pi c^2)^2}{2mc^2} + 2m_\pi c^2 \\ m_\pi c^2 &= 0.135\ \text{GeV} \end{aligned}`,
    symbols: [...ENERGIES, { tex: String.raw`m_\pi c^2`, key: "collider_pion", unit: "GeV" }],
  },
  antiproton: {
    tex: String.raw`T = 6\,mc^2`,
    symbols: ENERGIES,
  },
  available: {
    tex: String.raw`\begin{aligned} W &= \sqrt{2T\,mc^2 + (2mc^2)^2} \\ &\quad - 2mc^2 \\ T &= 6800\ \text{GeV} \end{aligned}`,
    symbols: [FREE, ...ENERGIES],
  },
  ninety: {
    tex: String.raw`\frac{W_2}{W_1} \approx 90`,
    symbols: [
      { tex: String.raw`W_2`, key: "collider_W2", unit: "GeV" },
      { tex: String.raw`W_1`, key: "collider_W1", unit: "GeV" },
    ],
  },
  billion: {
    tex: String.raw`\begin{aligned} R &= L\,\sigma \\ L &= 2 \cdot 10^{34}\ \text{cm}^{-2}\,\text{s}^{-1} \\ \sigma &= 7.81 \cdot 10^{-26}\ \text{cm}^2 \end{aligned}`,
    symbols: [
      { tex: "R", key: "collider_R", unit: "1/s" },
      { tex: "L", key: "collider_L", unit: "1/(cm²·s)" },
      { tex: String.raw`\sigma`, key: "collider_sigma", unit: "cm²" },
    ],
  },
  match: {
    tex: String.raw`\begin{aligned} T' &= \frac{2T^2}{mc^2} + 4T \\ T &= 6800\ \text{GeV} \end{aligned}`,
    symbols: [{ tex: "T'", key: "collider_rival", unit: "GeV" }, ...ENERGIES],
  },
});
