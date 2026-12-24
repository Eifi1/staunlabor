import { exhibitChecks } from "../check-types";
import cases from "./comet.json";

export const CHECKS = exhibitChecks(cases, {
  light: {
    tex: String.raw`\beta = \frac{3\,L}{16\pi\,GM\,c\,\rho\,s} = 0.574`,
    symbols: [
      { tex: String.raw`\beta`, key: "comet_beta" },
      { tex: "L", key: "comet_L", unit: "W" },
      { tex: "GM", key: "comet_GM", unit: "m³/s²" },
      { tex: "c", key: "comet_c", unit: "m/s" },
      { tex: String.raw`\rho`, key: "comet_rho", unit: "kg/m³" },
      { tex: "s", key: "comet_s", unit: "m" },
    ],
  },
  inbound: {
    tex: String.raw`\begin{gathered} \tan\varepsilon = \frac{V_\text{t}}{w - V_\text{r}} \\ w = 138.7\ \text{km/s} \end{gathered}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "comet_eps", unit: "°" },
      { tex: String.raw`V_\text{t}`, key: "comet_Vt", unit: "km/s" },
      { tex: String.raw`V_\text{r}`, key: "comet_Vr", unit: "km/s" },
      { tex: "w", key: "comet_w", unit: "km/s" },
    ],
  },
  slow: {
    tex: String.raw`\begin{gathered} \tan\varepsilon = \frac{V_\text{t}}{w - V_\text{r}} \\ w = 91.9\ \text{km/s} \end{gathered}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "comet_eps", unit: "°" },
      { tex: String.raw`V_\text{t}`, key: "comet_Vt", unit: "km/s" },
      { tex: String.raw`V_\text{r}`, key: "comet_Vr", unit: "km/s" },
      { tex: "w", key: "comet_w", unit: "km/s" },
    ],
  },
  late: {
    tex: String.raw`\begin{gathered} \tan\varepsilon = \frac{V_\text{t}}{w - V_\text{r}} \\ w = 240.5\ \text{km/s} \end{gathered}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "comet_eps", unit: "°" },
      { tex: String.raw`V_\text{t}`, key: "comet_Vt", unit: "km/s" },
      { tex: String.raw`V_\text{r}`, key: "comet_Vr", unit: "km/s" },
      { tex: "w", key: "comet_w", unit: "km/s" },
    ],
  },
  nearest: {
    tex: String.raw`\tan\varepsilon = \frac{V}{w} = \frac{54.52}{400}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "comet_eps", unit: "°" },
      { tex: "V", key: "comet_V", unit: "km/s" },
      { tex: "w", key: "comet_w", unit: "km/s" },
    ],
  },
  grain: {
    tex: String.raw`\begin{gathered} d = |\vec r_\text{K} - \vec r_\text{C}| \\ e_\text{K} = \frac{1 + e}{1 - \beta} - 1 \end{gathered}`,
    symbols: [
      { tex: "d", key: "comet_d", unit: "au" },
      { tex: String.raw`\vec r_\text{K}`, key: "comet_rK", unit: "au" },
      { tex: String.raw`\vec r_\text{C}`, key: "comet_rC", unit: "au" },
      { tex: String.raw`e_\text{K}`, key: "comet_eK" },
      { tex: "e", key: "comet_e" },
      { tex: String.raw`\beta`, key: "comet_beta" },
    ],
  },
});
