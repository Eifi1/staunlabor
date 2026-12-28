import { exhibitChecks } from "../check-types";
import cases from "./glasstear.json";

const s = { tex: String.raw`\sigma_s`, key: "glasstear_s", unit: "MPa" };
const d = { tex: "d", key: "glasstear_d", unit: "mm" };
const D = { tex: "D", key: "glasstear_D", unit: "mm" };
const h = { tex: "h", key: "glasstear_h", unit: "W/(m²·K)" };
const R = { tex: "R", key: "glasstear_R", unit: "m" };
const k = { tex: "k", key: "glasstear_k", unit: "W/(m·K)" };
const Tg = { tex: "T_g", key: "glasstear_Tg", unit: "°C" };
const Tw = { tex: "T_w", key: "glasstear_Tw", unit: "°C" };

export const CHECKS = exhibitChecks(cases, {
  squeeze: { tex: String.raw`\sigma_s = \frac{400 + 700}{2}\ \text{MPa}`, symbols: [s] },
  skin: { tex: String.raw`d = 0.1\,D`, symbols: [d, D] },
  slow: {
    tex: String.raw`\begin{gathered} \sigma_s = 3 \cdot \frac{2}{5}\,\frac{\alpha E}{1 - \nu}\,\Delta T \\ \Delta T = \frac{h R}{2k}\,(T_g - T_w) \end{gathered}`,
    symbols: [
      s,
      { tex: String.raw`\alpha`, key: "glasstear_alpha", unit: "1/K" },
      { tex: "E", key: "glasstear_E", unit: "MPa" },
      { tex: String.raw`\nu`, key: "glasstear_nu" },
      { tex: String.raw`\Delta T`, key: "glasstear_dT", unit: "K" },
      h,
      R,
      k,
      Tg,
      Tw,
    ],
  },
  freezes: {
    tex: String.raw`\begin{gathered} \sum_n C_n\,e^{-\zeta_n^2 \kappa t / R^2} = \frac{T_g - T_w}{T_0 - T_w} \\ 1 - \zeta_n \cot \zeta_n = \frac{h R}{k} \\ C_n = \frac{4\,(\sin \zeta_n - \zeta_n \cos \zeta_n)}{2 \zeta_n - \sin 2 \zeta_n} \end{gathered}`,
    symbols: [
      { tex: "t", key: "glasstear_tg", unit: "s" },
      { tex: String.raw`\zeta_n`, key: "glasstear_zeta" },
      { tex: "C_n", key: "glasstear_Cn" },
      { tex: String.raw`\kappa`, key: "glasstear_kappa", unit: "m²/s" },
      { tex: "T_0", key: "glasstear_T0", unit: "°C" },
      R,
      h,
      k,
      Tg,
      Tw,
    ],
  },
  tail: { tex: String.raw`d = \frac{1}{2}\left(1 - \frac{1}{\sqrt{2}}\right) D`, symbols: [d, D] },
  burst: {
    tex: String.raw`t = \frac{L}{v}`,
    symbols: [
      { tex: "t", key: "glasstear_tb", unit: "s" },
      { tex: "L", key: "glasstear_L", unit: "m" },
      { tex: "v", key: "glasstear_v", unit: "m/s" },
    ],
  },
});
