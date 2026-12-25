import { exhibitChecks } from "../check-types";
import cases from "./rcd.json";

const missing = { tex: String.raw`I_\Delta`, key: "rcd_missing", unit: "A" };
const rated = { tex: String.raw`I_{\Delta n}`, key: "rcd_rated", unit: "A" };
const off = { tex: String.raw`t_{\text{off}}`, key: "rcd_t_off", unit: "ms" };
const out = { tex: String.raw`i_{\text{out}}`, key: "rcd_i_out", unit: "A" };
const back = { tex: String.raw`i_{\text{back}}`, key: "rcd_i_back", unit: "A" };

export const CHECKS = exhibitChecks(cases, {
  body: {
    tex: String.raw`I_\Delta = \frac{U}{R} = \frac{230\ \text{V}}{1000\ \Omega}`,
    symbols: [missing, { tex: "U", key: "rcd_U", unit: "V" }, { tex: "R", key: "rcd_R", unit: "Ω" }],
  },
  fast: {
    tex: String.raw`I_\Delta \ge 5\,I_{\Delta n} \ \Rightarrow\ t_{\text{off}} \le 40\ \text{ms}`,
    symbols: [missing, rated, off],
  },
  half: {
    tex: String.raw`I_\Delta \le \tfrac{1}{2}\,I_{\Delta n}`,
    symbols: [missing, rated],
  },
  second: {
    tex: String.raw`I_{c_1}(1\ \text{s}) = 50\ \text{mA}`,
    symbols: [{ tex: "I_{c_1}", key: "rcd_I_c1", unit: "mA" }],
  },
  wires: {
    tex: String.raw`i_{\text{out}} - i_{\text{back}} = 0`,
    symbols: [out, back],
  },
  sum: {
    tex: String.raw`I_\Delta = \sqrt{\overline{\left(i_{\text{out}} - i_{\text{back}}\right)^2}}`,
    symbols: [missing, out, back],
  },
});
