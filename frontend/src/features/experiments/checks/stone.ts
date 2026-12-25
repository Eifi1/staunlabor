import { exhibitChecks } from "../check-types";
import cases from "./stone.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  weight: {
    tex: String.raw`M\,g = \pi\,r_i^2\,p_r + \int_{r_i}^{R} p_r\,\frac{\ln(R/r)}{\ln(R/r_i)}\,2\pi r\,\mathrm{d}r = \frac{\pi\,p_r\,(R^2 - r_i^2)}{2\,\ln(R/r_i)}`,
    symbols: [
      { tex: "M", key: "stone_M", unit: "kg" },
      G,
      { tex: "p_r", key: "stone_pr", unit: "Pa" },
      { tex: "r", key: "stone_r", unit: "m" },
      { tex: "r_i", key: "stone_ri", unit: "m" },
      { tex: "R", key: "stone_R", unit: "m" },
    ],
  },
  lift: {
    tex: String.raw`p_{\text{lift}}\,\pi\,r_i^2 = M\,g \ \Rightarrow\ p_{\text{lift}} = \frac{M\,g}{\pi\,r_i^2}`,
    symbols: [
      { tex: String.raw`p_{\text{lift}}`, key: "stone_plift", unit: "Pa" },
      { tex: "M", key: "stone_M", unit: "kg" },
      G,
      { tex: "r_i", key: "stone_ri", unit: "m" },
    ],
  },
  film: {
    tex: String.raw`Q = \frac{\pi\,h^3\,p_r}{6\,\eta\,\ln(R/r_i)}, \quad p_r = \frac{2\,M\,g\,\ln(R/r_i)}{\pi\,(R^2 - r_i^2)} \ \Rightarrow\ h = \left(\frac{6\,\eta\,Q\,\ln(R/r_i)}{\pi\,p_r}\right)^{1/3}`,
    symbols: [
      { tex: "h", key: "stone_h", unit: "m" },
      { tex: "Q", key: "stone_Q", unit: "m³/s" },
      { tex: String.raw`\eta`, key: "stone_eta", unit: "Pa·s" },
      { tex: "p_r", key: "stone_pr", unit: "Pa" },
      { tex: "r_i, R", key: "stone_riR", unit: "m" },
    ],
  },
  pocket: {
    tex: String.raw`\ln\frac{R}{r_i} = \frac{1}{4}\left(\frac{R^2}{r_i^2} - 1\right) \ \Rightarrow\ \frac{r_i}{R} = 0.53`,
    symbols: [{ tex: "r_i, R", key: "stone_riR", unit: "m" }],
  },
  spin_down: {
    tex: String.raw`I\,\frac{\mathrm{d}\omega}{\mathrm{d}t} = F\,R - \frac{\pi\,\eta\,(R^4 - r_i^4)}{2\,h}\,\omega, \qquad I = \tfrac{1}{2}\,M\,R^2`,
    symbols: [
      { tex: "I", key: "stone_I", unit: "kg·m²" },
      { tex: String.raw`\omega`, key: "stone_omega", unit: "rad/s" },
      { tex: "t", key: "stone_t", unit: "s" },
      { tex: "F", key: "stone_F", unit: "N" },
      { tex: "h", key: "stone_h", unit: "m" },
      { tex: String.raw`\eta`, key: "stone_eta", unit: "Pa·s" },
      { tex: "r_i, R", key: "stone_riR", unit: "m" },
      { tex: "M", key: "stone_M", unit: "kg" },
    ],
  },
  dry: {
    tex: String.raw`F_f = \frac{M_f}{R}, \qquad M_f = \tfrac{2}{3}\,f\,M\,g\,\frac{R^3 - r_i^3}{R^2 - r_i^2}, \quad f = 0.6`,
    symbols: [
      { tex: "F_f", key: "stone_Ff", unit: "N" },
      { tex: "M_f", key: "stone_Mf", unit: "N·m" },
      { tex: "f", key: "stone_f" },
      { tex: "M", key: "stone_M", unit: "kg" },
      G,
      { tex: "r_i, R", key: "stone_riR", unit: "m" },
    ],
  },
});
