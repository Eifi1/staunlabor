import { exhibitChecks } from "../check-types";
import cases from "./churchbell.json";

export const CHECKS = exhibitChecks(cases, {
  strike: {
    tex: String.raw`f_S = \frac{f_1}{2}`,
    symbols: [
      { tex: "f_S", key: "churchbell_fS", unit: "Hz" },
      { tex: "f_1", key: "churchbell_f1", unit: "Hz" },
    ],
  },
  freiburg: {
    tex: String.raw`f_S = \frac{615.8\,\mathrm{Hz}}{2}`,
    symbols: [{ tex: "f_S", key: "churchbell_fS", unit: "Hz" }],
  },
  second: {
    tex: String.raw`f_S = \frac{f_7}{2}`,
    symbols: [
      { tex: "f_S", key: "churchbell_fS", unit: "Hz" },
      { tex: "f_7", key: "churchbell_f7", unit: "Hz" },
    ],
  },
  small: {
    tex: String.raw`f_P = 323.7\,\mathrm{Hz} \cdot \frac{2000}{723.4}`,
    symbols: [{ tex: "f_P", key: "churchbell_fP", unit: "Hz" }],
  },
  gap: {
    tex: String.raw`c = 1200 \log_2 \frac{f_P}{f_N / 2}`,
    symbols: [
      { tex: "c", key: "churchbell_c", unit: "cent" },
      { tex: "f_P", key: "churchbell_fP", unit: "Hz" },
      { tex: "f_N", key: "churchbell_fN", unit: "Hz" },
    ],
  },
  hum: {
    tex: String.raw`2.79 \cdot 0.6^{\,t} = 10.60 \cdot 0.6^{\,5t}`,
    symbols: [{ tex: "t", key: "churchbell_t", unit: "s" }],
  },
});
