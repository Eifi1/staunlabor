import { exhibitChecks } from "../check-types";
import cases from "./bowedstring.json";

export const CHECKS = exhibitChecks(cases, {
  slip_speed: {
    tex: String.raw`v_\mathrm{s} = v_\mathrm{b}\left(\frac{1}{\beta} - 1\right)`,
    symbols: [
      { tex: String.raw`v_\mathrm{s}`, key: "bowedstring_vs", unit: "m/s" },
      { tex: String.raw`v_\mathrm{b}`, key: "bowedstring_vb", unit: "m/s" },
      { tex: String.raw`\beta`, key: "bowedstring_beta" },
    ],
  },
  slip_share: {
    tex: String.raw`\frac{t_\mathrm{s}}{P} = \beta`,
    symbols: [
      { tex: String.raw`t_\mathrm{s}`, key: "bowedstring_ts", unit: "s" },
      { tex: "P", key: "bowedstring_P", unit: "s" },
      { tex: String.raw`\beta`, key: "bowedstring_beta" },
    ],
  },
  way: {
    tex: String.raw`A = \frac{v_\mathrm{b}\,(1 - \beta)}{f}`,
    symbols: [
      { tex: "A", key: "bowedstring_A", unit: "m" },
      { tex: String.raw`v_\mathrm{b}`, key: "bowedstring_vb", unit: "m/s" },
      { tex: String.raw`\beta`, key: "bowedstring_beta" },
      { tex: "f", key: "bowedstring_f", unit: "Hz" },
    ],
  },
  most: {
    tex: String.raw`F_{\max} = \frac{2\,Z\,v_\mathrm{b}}{\beta\,\Delta\mu}`,
    symbols: [
      { tex: String.raw`F_{\max}`, key: "bowedstring_Fmax", unit: "N" },
      { tex: "Z", key: "bowedstring_Z", unit: "kg/s" },
      { tex: String.raw`v_\mathrm{b}`, key: "bowedstring_vb", unit: "m/s" },
      { tex: String.raw`\beta`, key: "bowedstring_beta" },
      { tex: String.raw`\Delta\mu`, key: "bowedstring_dmu" },
    ],
  },
  least: {
    tex: String.raw`F_{\min} = \frac{Z^2\,v_\mathrm{b}}{2\,R\,\beta^2\,\Delta\mu}`,
    symbols: [
      { tex: String.raw`F_{\min}`, key: "bowedstring_Fmin", unit: "N" },
      { tex: "Z", key: "bowedstring_Z", unit: "kg/s" },
      { tex: String.raw`v_\mathrm{b}`, key: "bowedstring_vb", unit: "m/s" },
      { tex: "R", key: "bowedstring_R", unit: "kg/s" },
      { tex: String.raw`\beta`, key: "bowedstring_beta" },
      { tex: String.raw`\Delta\mu`, key: "bowedstring_dmu" },
    ],
  },
  lens: {
    tex: String.raw`\begin{gathered} A = 2 \cdot 4\,\beta\,(1 - \beta)\,y_\mathrm{m} \\ y_\mathrm{m} = \frac{v_\mathrm{b}}{8\,\beta\,f} \end{gathered}`,
    symbols: [
      { tex: "A", key: "bowedstring_A", unit: "m" },
      { tex: String.raw`\beta`, key: "bowedstring_beta" },
      { tex: String.raw`y_\mathrm{m}`, key: "bowedstring_ym", unit: "m" },
      { tex: String.raw`v_\mathrm{b}`, key: "bowedstring_vb", unit: "m/s" },
      { tex: "f", key: "bowedstring_f", unit: "Hz" },
    ],
  },
});
