import { exhibitChecks } from "../check-types";
import cases from "./atomhop.json";

const D = { tex: "D", key: "atomhop_D", unit: "cm²/s" };
const D0 = { tex: "D_0", key: "atomhop_D0", unit: "cm²/s" };
const Q = { tex: "Q", key: "atomhop_Q", unit: "cal/mol" };
const R = { tex: "R", key: "atomhop_R", unit: "cal/(mol·K)" };
const T = { tex: "T", key: "atomhop_T", unit: "K" };
const t = { tex: "t", key: "atomhop_t", unit: "s" };

const RATE = { tex: String.raw`D = D_0\,e^{-\frac{Q}{R\,T}}`, symbols: [D, D0, Q, R, T] };

export const CHECKS = exhibitChecks(cases, {
  melt: {
    tex: String.raw`D = D_s\,e^{-\frac{Q}{R}\left(\frac{1}{T} - \frac{1}{T_s}\right)}`,
    symbols: [
      D,
      { tex: "D_s", key: "atomhop_Ds", unit: "cm²/s" },
      Q,
      R,
      T,
      { tex: "T_s", key: "atomhop_Ts", unit: "K" },
    ],
  },
  rod: RATE,
  orders: {
    tex: String.raw`\lg \frac{D_{\mathrm{Au}}}{D_{\mathrm{Pb}}}`,
    symbols: [
      { tex: String.raw`D_{\mathrm{Au}}`, key: "atomhop_DAu", unit: "cm²/s" },
      { tex: String.raw`D_{\mathrm{Pb}}`, key: "atomhop_DPb", unit: "cm²/s" },
    ],
  },
  slices: {
    tex: String.raw`\frac{\overline{\operatorname{erfc}(x/\ell)}_4}{\overline{\operatorname{erfc}(x/\ell)}_1} = \frac{1.5}{26}`,
    symbols: [
      { tex: "x", key: "atomhop_x", unit: "mm" },
      { tex: String.raw`\ell`, key: "atomhop_l", unit: "mm" },
      { tex: String.raw`\operatorname{erfc}`, key: "atomhop_erfc" },
    ],
  },
  wait: {
    tex: String.raw`\tau = \frac{f\,d^2}{6\,D}`,
    symbols: [
      { tex: String.raw`\tau`, key: "atomhop_tau", unit: "s" },
      { tex: "f", key: "atomhop_f" },
      { tex: "d", key: "atomhop_d", unit: "cm" },
      D,
    ],
  },
  still: {
    tex: String.raw`\begin{gathered} \ell = 2\sqrt{D\,t} \\ D = D_0\,e^{-\frac{Q}{R\,T}} \end{gathered}`,
    symbols: [{ tex: String.raw`\ell`, key: "atomhop_l", unit: "cm" }, D, t, D0, Q, R, T],
  },
});
