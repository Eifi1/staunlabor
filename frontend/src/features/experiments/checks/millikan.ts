import { exhibitChecks } from "../check-types";
import cases from "./millikan.json";

export const CHECKS = exhibitChecks(cases, {
  fall: {
    tex: String.raw`v = \frac{2\,a^2\,(\rho - \rho_\text{L})\,g}{9\,\eta}\left(1 + \frac{c}{a}\right)`,
    symbols: [
      { tex: "v", key: "millikan_v", unit: "m/s" },
      { tex: "a", key: "millikan_a", unit: "m" },
      { tex: String.raw`\rho`, key: "millikan_rho", unit: "kg/m³" },
      { tex: String.raw`\rho_\text{L}`, key: "millikan_rho_air", unit: "kg/m³" },
      { tex: "g", key: "millikan_g", unit: "m/s²" },
      { tex: String.raw`\eta`, key: "millikan_eta", unit: "Pa·s" },
      { tex: "c", key: "millikan_c", unit: "m" },
    ],
  },
  slip: {
    tex: String.raw`\begin{aligned} \frac{q_\text{S}}{q} &= \left(1 + \frac{c}{a}\right)^{3/2} \\ &= \frac{5.065}{4.774}\left(\frac{1824}{1825}\right)^{3/2} \end{aligned}`,
    symbols: [
      { tex: String.raw`q_\text{S}`, key: "millikan_qs", unit: "C" },
      { tex: "q", key: "millikan_q", unit: "C" },
      { tex: "c", key: "millikan_c", unit: "m" },
      { tex: "a", key: "millikan_a", unit: "m" },
    ],
  },
  hold: {
    tex: String.raw`\begin{aligned} U &= \frac{V}{1 + t_\text{f}/t_\text{s}} \\ &= \frac{5103\ \text{V}}{1 + 18.74/17.77} \end{aligned}`,
    symbols: [
      { tex: "U", key: "millikan_u", unit: "V" },
      { tex: "V", key: "millikan_v0", unit: "V" },
      { tex: String.raw`t_\text{f}`, key: "millikan_tf", unit: "s" },
      { tex: String.raw`t_\text{s}`, key: "millikan_tr", unit: "s" },
    ],
  },
  helping: {
    tex: String.raw`e = 1.602176634 \cdot 10^{-19}\ \text{C}`,
    symbols: [{ tex: "e", key: "millikan_e", unit: "C" }],
  },
  old: {
    tex: String.raw`e' \approx e\left(\frac{\eta'}{\eta}\right)^{3/2}`,
    symbols: [
      { tex: "e'", key: "millikan_eold", unit: "C" },
      { tex: "e", key: "millikan_e", unit: "C" },
      { tex: String.raw`\eta'`, key: "millikan_old", unit: "Pa·s" },
      { tex: String.raw`\eta`, key: "millikan_eta", unit: "Pa·s" },
    ],
  },
});
