import { exhibitChecks } from "../check-types";
import cases from "./twostreams.json";

const GAP = { tex: "T", key: "twostreams_T", unit: "ms" };
const MOST = { tex: "I_c", key: "twostreams_Ic" };

export const CHECKS = exhibitChecks(cases, {
  line: {
    tex: String.raw`\begin{aligned} I_c &= 0.15\,(T - 100) \\ &= 0.15 \cdot 80 \end{aligned}`,
    symbols: [MOST, GAP],
  },
  trill: {
    tex: String.raw`2 \le \frac{I_F + I_c}{2} \le 3`,
    symbols: [{ tex: "I_F", key: "twostreams_IF" }, MOST],
  },
  prelude: {
    tex: String.raw`n = \frac{1000}{T}`,
    symbols: [{ tex: "n", key: "twostreams_n", unit: "1/s" }, GAP],
  },
  fifth: {
    tex: String.raw`f_h = 1000 \cdot \bigl(2^{1/12}\bigr)^7`,
    symbols: [{ tex: "f_h", key: "twostreams_fh", unit: "Hz" }],
  },
  octave: {
    tex: String.raw`T_c = 100 + \frac{12}{0.15}`,
    symbols: [{ tex: "T_c", key: "twostreams_Tc", unit: "ms" }],
  },
  low_voice: {
    tex: String.raw`n_t = \frac{1000}{4\,T}`,
    symbols: [{ tex: "n_t", key: "twostreams_nt", unit: "1/s" }, GAP],
  },
});
