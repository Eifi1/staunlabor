import { exhibitChecks } from "../check-types";
import cases from "./centrifuge.json";

const PULL = { tex: String.raw`\mathrm{RCF}`, key: "centrifuge_rcf", unit: "g" };
const SHARE = { tex: String.raw`\varphi`, key: "centrifuge_phi" };
const ALONE = { tex: "v", key: "centrifuge_v", unit: "µm/s" };
const CLUMP = { tex: "N", key: "centrifuge_N" };

export const CHECKS = exhibitChecks(cases, {
  rcf: {
    tex: String.raw`\begin{gathered} \mathrm{RCF} = 1.118 \cdot 10^{-6}\, r\, N_r^2 \\[4pt] r = 140, \quad N_r = 3000 \end{gathered}`,
    symbols: [PULL, { tex: "r", key: "centrifuge_r", unit: "mm" }, { tex: "N_r", key: "centrifuge_Nr", unit: "1/min" }],
  },
  lone: {
    tex: String.raw`\begin{gathered} v = \frac{2}{9}\,\frac{(\rho_c - \rho_p)\,g\,R^2}{\eta\,f} \\[4pt] R = 2.78\ \text{µm} \end{gathered}`,
    symbols: [
      ALONE,
      { tex: String.raw`\rho_c`, key: "centrifuge_rhoc", unit: "kg/m³" },
      { tex: String.raw`\rho_p`, key: "centrifuge_rhop", unit: "kg/m³" },
      { tex: "g", key: "centrifuge_g", unit: "m/s²" },
      { tex: "R", key: "centrifuge_R", unit: "µm" },
      { tex: String.raw`\eta`, key: "centrifuge_eta", unit: "Pa·s" },
      { tex: "f", key: "centrifuge_f" },
    ],
  },
  crowd: {
    tex: String.raw`\frac{v}{w} = \frac{1}{(1 - \varphi)^{4.65}}, \quad \varphi = 0.55`,
    symbols: [ALONE, { tex: "w", key: "centrifuge_w", unit: "µm/s" }, SHARE],
  },
  clump: {
    tex: String.raw`\frac{v_N}{v_1} = N^{2/3}, \quad N = 15`,
    symbols: [
      { tex: "v_N", key: "centrifuge_vN", unit: "µm/s" },
      { tex: "v_1", key: "centrifuge_v1", unit: "µm/s" },
      CLUMP,
    ],
  },
  volume: {
    tex: String.raw`\begin{aligned} \int_0^h \varphi\,\mathrm{d}x &= \varphi_0\,H \\ &= 0.45 \cdot 80\ \text{mm} \end{aligned}`,
    symbols: [
      SHARE,
      { tex: "x", key: "centrifuge_x", unit: "mm" },
      { tex: "h", key: "centrifuge_h", unit: "mm" },
      { tex: String.raw`\varphi_0`, key: "centrifuge_phi0" },
      { tex: "H", key: "centrifuge_H", unit: "mm" },
    ],
  },
  minutes: {
    tex: String.raw`\begin{gathered} t_1 = t\,\sqrt{1 + \mathrm{RCF}^2} \\[4pt] t = 10\ \text{min}, \quad \mathrm{RCF} = 1409 \end{gathered}`,
    symbols: [{ tex: "t_1", key: "centrifuge_t1", unit: "d" }, { tex: "t", key: "centrifuge_t", unit: "min" }, PULL],
  },
});
