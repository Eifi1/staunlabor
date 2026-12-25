import { exhibitChecks } from "../check-types";
import cases from "./strobe.json";

export const CHECKS = exhibitChecks(cases, {
  still: {
    tex: String.raw`f' = f - n\,f_s = 60 - 1 \cdot 60 = 0`,
    symbols: [
      { tex: "f'", key: "strobe_fseen", unit: "1/s" },
      { tex: "f", key: "strobe_f", unit: "1/s" },
      { tex: "n", key: "strobe_n" },
      { tex: "f_s", key: "strobe_fs", unit: "Hz" },
    ],
  },
  backwards: {
    tex: String.raw`f' = f - n\,f_s = 60 - 1 \cdot 61 = -1\ \mathrm{s^{-1}}`,
    symbols: [
      { tex: "f'", key: "strobe_fseen", unit: "1/s" },
      { tex: "f", key: "strobe_f", unit: "1/s" },
      { tex: "n", key: "strobe_n" },
      { tex: "f_s", key: "strobe_fs", unit: "Hz" },
    ],
  },
  twelve_spokes: {
    tex: String.raw`f' = \frac{k f - n f_s}{k} = \frac{12 \cdot 2 - 1 \cdot 24}{12} = 0`,
    symbols: [
      { tex: "f'", key: "strobe_fseen", unit: "1/s" },
      { tex: "k", key: "strobe_k" },
      { tex: "f", key: "strobe_f", unit: "1/s" },
      { tex: "n", key: "strobe_n" },
      { tex: "f_s", key: "strobe_fs", unit: "Hz" },
    ],
  },
  four_spokes: {
    tex: String.raw`\Delta\varphi' = \Delta\varphi - \frac{360^\circ}{k} = 2.5 \cdot 30^\circ - \frac{360^\circ}{4} = 75^\circ - 90^\circ = -15^\circ`,
    symbols: [
      { tex: String.raw`\Delta\varphi'`, key: "strobe_dphi_seen", unit: "°" },
      { tex: String.raw`\Delta\varphi`, key: "strobe_dphi", unit: "°" },
      { tex: "k", key: "strobe_k" },
    ],
  },
  marked: {
    tex: String.raw`f'_M = \frac{1}{k}\,f_s = \frac{24}{12} = 2\ \mathrm{s^{-1}}`,
    symbols: [
      { tex: "f'_M", key: "strobe_fmark", unit: "1/s" },
      { tex: "k", key: "strobe_k" },
      { tex: "f_s", key: "strobe_fs", unit: "Hz" },
    ],
  },
  alias: {
    tex: String.raw`f_N(k f) = k f + N f_s, \quad N = -1:\ 30 - 30.5 = -0.5\ \mathrm{Hz}, \qquad f' = \frac{-0.5\ \mathrm{Hz}}{6}`,
    symbols: [
      { tex: "f_N", key: "strobe_falias", unit: "Hz" },
      { tex: "k f", key: "strobe_kf", unit: "1/s" },
      { tex: "N", key: "strobe_N" },
      { tex: "f_s", key: "strobe_fs", unit: "Hz" },
      { tex: "f'", key: "strobe_fseen", unit: "1/s" },
    ],
  },
});
