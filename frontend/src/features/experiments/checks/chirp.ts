import { exhibitChecks } from "../check-types";
import cases from "./chirp.json";

export const CHECKS = exhibitChecks(cases, {
  catalogue: {
    tex: String.raw`\mathcal{M} = \frac{(m_1 m_2)^{3/5}}{(m_1 + m_2)^{1/5}}`,
    symbols: [
      { tex: String.raw`\mathcal{M}`, key: "chirp_Mc", unit: "kg" },
      { tex: "m_1, m_2", key: "chirp_m", unit: "kg" },
    ],
  },
  apart: {
    tex: String.raw`r = \sqrt[3]{\frac{G\,M}{(\pi f)^2}}`,
    symbols: [
      { tex: "r", key: "chirp_r", unit: "m" },
      { tex: "G", key: "chirp_G", unit: "m³/(kg·s²)" },
      { tex: "M", key: "chirp_M", unit: "kg" },
      { tex: "f", key: "chirp_f", unit: "Hz" },
    ],
  },
  cycles: {
    tex: String.raw`N = \frac{1}{32\pi}\left(\frac{\pi\,G\,\mathcal{M}\,f}{c^3}\right)^{-5/3}`,
    symbols: [
      { tex: "N", key: "chirp_N" },
      { tex: "G", key: "chirp_G", unit: "m³/(kg·s²)" },
      { tex: String.raw`\mathcal{M}`, key: "chirp_Mc", unit: "kg" },
      { tex: "f", key: "chirp_f", unit: "Hz" },
      { tex: "c", key: "chirp_c", unit: "m/s" },
    ],
  },
  hundred: {
    tex: String.raw`t = \frac{5}{256}\,(\pi f)^{-8/3}\left(\frac{G\,\mathcal{M}}{c^3}\right)^{-5/3}`,
    symbols: [
      { tex: "t", key: "chirp_t", unit: "s" },
      { tex: "f", key: "chirp_f", unit: "Hz" },
      { tex: "G", key: "chirp_G", unit: "m³/(kg·s²)" },
      { tex: String.raw`\mathcal{M}`, key: "chirp_Mc", unit: "kg" },
      { tex: "c", key: "chirp_c", unit: "m/s" },
    ],
  },
  laps: {
    tex: String.raw`f = \frac{1}{\pi}\sqrt{\frac{G\,M}{r^3}}`,
    symbols: [
      { tex: "f", key: "chirp_f", unit: "Hz" },
      { tex: "G", key: "chirp_G", unit: "m³/(kg·s²)" },
      { tex: "M", key: "chirp_M", unit: "kg" },
      { tex: "r", key: "chirp_r", unit: "m" },
    ],
  },
  arms: {
    tex: String.raw`\Delta L = \frac{4\,L}{d}\left(\frac{G\,\mathcal{M}}{c^2}\right)^{5/3}\left(\frac{\pi f}{c}\right)^{2/3}`,
    symbols: [
      { tex: String.raw`\Delta L`, key: "chirp_dL", unit: "m" },
      { tex: "L", key: "chirp_L", unit: "m" },
      { tex: "d", key: "chirp_d", unit: "m" },
      { tex: "G", key: "chirp_G", unit: "m³/(kg·s²)" },
      { tex: String.raw`\mathcal{M}`, key: "chirp_Mc", unit: "kg" },
      { tex: "c", key: "chirp_c", unit: "m/s" },
      { tex: "f", key: "chirp_f", unit: "Hz" },
    ],
  },
});
