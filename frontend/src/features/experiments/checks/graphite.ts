import { exhibitChecks } from "../check-types";
import cases from "./graphite.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  push: {
    tex: String.raw`F_f = \frac{3\mu_0\,M^2\,|\chi|}{4\pi\,D^4}, \qquad D = 2a = s, \qquad M = \frac{B_r\,s^3}{\mu_0}, \qquad \frac{\mu - 1}{\mu + 1} \approx \frac{\chi}{2}`,
    symbols: [
      { tex: "F_f", key: "graphite_Ff", unit: "N" },
      { tex: String.raw`\mu_0`, key: "graphite_mu0", unit: "N/A²" },
      { tex: "M", key: "graphite_M", unit: "A·m²" },
      { tex: String.raw`\chi`, key: "graphite_chi" },
      { tex: String.raw`\mu`, key: "graphite_mu" },
      { tex: "D", key: "graphite_D", unit: "m" },
      { tex: "a", key: "graphite_a", unit: "m" },
      { tex: "s", key: "graphite_s", unit: "m" },
      { tex: "B_r", key: "graphite_Br", unit: "T" },
    ],
  },
  lift_off: {
    tex: String.raw`-M\,B'\!\left(h - \tfrac{s}{2}\right) + F_f\!\left(\tfrac{s}{2}\right) = m\,g, \qquad B(H) = \frac{B_R}{2}\left[\frac{H + l}{\sqrt{(H + l)^2 + R_o^2}} - \frac{H}{\sqrt{H^2 + R_o^2}}\right] - \left(R_o \to R_i\right)`,
    symbols: [
      { tex: "M", key: "graphite_M", unit: "A·m²" },
      { tex: "B, B'", key: "graphite_B", unit: "T, T/m" },
      { tex: "H", key: "graphite_H", unit: "m" },
      { tex: "h", key: "graphite_h", unit: "m" },
      { tex: "s", key: "graphite_s", unit: "m" },
      { tex: "F_f", key: "graphite_Ff", unit: "N" },
      { tex: "m", key: "graphite_m", unit: "kg" },
      G,
      { tex: "B_R", key: "graphite_BR", unit: "T" },
      { tex: "l", key: "graphite_l", unit: "m" },
      { tex: "R_o, R_i", key: "graphite_R", unit: "m" },
    ],
  },
  window: {
    tex: String.raw`F(a) = -M\,B'(h - a) + F_f(a) - m\,g, \qquad h_\uparrow:\ F\!\left(\tfrac{s}{2}\right) = 0, \qquad h_\downarrow:\ \min_a F(a) = 0, \qquad w = h_\uparrow - h_\downarrow`,
    symbols: [
      { tex: "F", key: "graphite_F", unit: "N" },
      { tex: "a", key: "graphite_a", unit: "m" },
      { tex: "h", key: "graphite_h", unit: "m" },
      { tex: String.raw`h_\uparrow`, key: "graphite_hup", unit: "m" },
      { tex: String.raw`h_\downarrow`, key: "graphite_hdown", unit: "m" },
      { tex: "w", key: "graphite_w", unit: "m" },
    ],
  },
  bounce: {
    tex: String.raw`f = \frac{1}{2\pi}\sqrt{\frac{1}{m}\left(\frac{6\mu_0\,M^2\,|\chi|}{\pi\,D^5} - M\,B''\right)}, \qquad D = 2a`,
    symbols: [
      { tex: "f", key: "graphite_f", unit: "Hz" },
      { tex: "m", key: "graphite_m", unit: "kg" },
      { tex: "M", key: "graphite_M", unit: "A·m²" },
      { tex: "D", key: "graphite_D", unit: "m" },
      { tex: "B''", key: "graphite_B2", unit: "T/m²" },
    ],
  },
  earnshaw: {
    tex: String.raw`C_z = C_r = 0:\quad K_v = -\tfrac12\,M\,B'', \qquad K_h = \tfrac14\,M\left(B'' - \frac{B'^2}{2B}\right) > 0 \ \Rightarrow\ K_v < 0`,
    symbols: [
      { tex: "C_z, C_r", key: "graphite_C" },
      { tex: "K_v, K_h", key: "graphite_K", unit: "N/m" },
      { tex: "M", key: "graphite_M", unit: "A·m²" },
      { tex: "B, B', B''", key: "graphite_B012", unit: "T, T/m, T/m²" },
    ],
  },
  frog: {
    tex: String.raw`B\,B' = -\frac{\mu_0\,\rho\,g}{|\chi|}, \qquad \chi = -8.8\cdot 10^{-6}, \quad \rho = 1000\ \text{kg/m}^3`,
    symbols: [
      { tex: "B, B'", key: "graphite_B", unit: "T, T/m" },
      { tex: String.raw`\mu_0`, key: "graphite_mu0", unit: "N/A²" },
      { tex: String.raw`\rho`, key: "graphite_rho", unit: "kg/m³" },
      G,
      { tex: String.raw`\chi`, key: "graphite_chi" },
    ],
  },
});
