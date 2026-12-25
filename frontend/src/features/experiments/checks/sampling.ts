import { exhibitChecks } from "../check-types";
import cases from "./sampling.json";

export const CHECKS = exhibitChecks(cases, {
  fold: {
    tex: String.raw`f_r = f_s - 0.6\,f_s = 0.4 \cdot 10\,000\,\mathrm{Hz}`,
    symbols: [
      { tex: "f_r", key: "sampling_fr", unit: "Hz" },
      { tex: "f_s", key: "sampling_fs", unit: "Hz" },
    ],
  },
  whistle: {
    tex: String.raw`f_r = \min_N \left|\, f + N f_s \right|`,
    symbols: [
      { tex: "f_r", key: "sampling_fr", unit: "Hz" },
      { tex: "f", key: "sampling_f", unit: "Hz" },
      { tex: "N", key: "sampling_N" },
      { tex: "f_s", key: "sampling_fs", unit: "Hz" },
    ],
  },
  disc: {
    tex: String.raw`f_g = \frac{f_s}{2}`,
    symbols: [
      { tex: "f_g", key: "sampling_fg", unit: "Hz" },
      { tex: "f_s", key: "sampling_fs", unit: "Hz" },
    ],
  },
  sixteen: {
    tex: String.raw`L \approx 1.761 + 6.02\,Q`,
    symbols: [
      { tex: "L", key: "sampling_L", unit: "dB" },
      { tex: "Q", key: "sampling_Q", unit: "bit" },
    ],
  },
  phone: {
    tex: String.raw`R = f_s\,Q`,
    symbols: [
      { tex: "R", key: "sampling_R", unit: "bit/s" },
      { tex: "f_s", key: "sampling_fs", unit: "Hz" },
      { tex: "Q", key: "sampling_Q", unit: "bit" },
    ],
  },
  one_bit: {
    tex: String.raw`L = 10 \log_{10} \frac{\tfrac12}{\tfrac12 - \tfrac{2}{\pi} + \tfrac14}`,
    symbols: [{ tex: "L", key: "sampling_L", unit: "dB" }],
  },
});
