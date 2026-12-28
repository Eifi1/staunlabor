import { exhibitChecks } from "../check-types";
import cases from "./billionbeats.json";

const PULSE = { tex: "f", key: "billionbeats_f", unit: "1/min" };
const LIFE = { tex: "L", key: "billionbeats_L", unit: "a" };
const MASS = { tex: "M", key: "billionbeats_M", unit: "kg" };
const BEATS = { tex: "N", key: "billionbeats_N" };

export const CHECKS = exhibitChecks(cases, {
  mouse: {
    tex: String.raw`f = 241\left(\frac{M}{1\ \text{kg}}\right)^{-0.25}`,
    symbols: [PULSE, MASS],
  },
  elephant: {
    tex: String.raw`\ln L = 0.851 + 0.209\,\ln M_\text{g}`,
    symbols: [LIFE, { tex: String.raw`M_\text{g}`, key: "billionbeats_Mg", unit: "g" }],
  },
  levine: {
    tex: String.raw`\bar N = \left(N_1 N_2 \cdots N_{36}\right)^{1/36}`,
    symbols: [
      { tex: String.raw`\bar N`, key: "billionbeats_mean" },
      { tex: "N_1", key: "billionbeats_N1" },
    ],
  },
  twelve: {
    tex: String.raw`q = \frac{f_1}{f_2}`,
    symbols: [
      { tex: "q", key: "billionbeats_q" },
      { tex: "f_1", key: "billionbeats_f1", unit: "1/min" },
      { tex: "f_2", key: "billionbeats_f2", unit: "1/min" },
    ],
  },
  whale: {
    tex: String.raw`N = 525\,960\,f\,L`,
    symbols: [BEATS, PULSE, LIFE],
  },
  cancel: {
    tex: String.raw`\frac{N_2}{N_1} = \left(\frac{M_2}{M_1}\right)^{-0.25 + 0.209}`,
    symbols: [
      { tex: "N_1, N_2", key: "billionbeats_N12" },
      { tex: "M_1, M_2", key: "billionbeats_M12", unit: "kg" },
    ],
  },
});
