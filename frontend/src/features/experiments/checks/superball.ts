import { exhibitChecks } from "../check-types";
import cases from "./superball.json";

export const CHECKS = exhibitChecks(cases, {
  grip: {
    tex: String.raw`\begin{gathered} e_x = -\frac{s'}{s} \\ s = v - R\,\omega \end{gathered}`,
    symbols: [
      { tex: "e_x", key: "superball_ex" },
      { tex: "s, s'", key: "superball_s", unit: "m/s" },
      { tex: "v", key: "superball_v", unit: "m/s" },
      { tex: "R", key: "superball_R", unit: "m" },
      { tex: String.raw`\omega`, key: "superball_omega", unit: "1/s" },
    ],
  },
  twice: {
    tex: String.raw`\frac{\omega'_{e_x = 1}}{\omega'_{e_x = 0}} = 2`,
    symbols: [
      { tex: String.raw`\omega'`, key: "superball_omega1", unit: "1/s" },
      { tex: "e_x", key: "superball_ex" },
    ],
  },
  billiard: {
    tex: String.raw`\begin{gathered} u' = c\,u + s\,W \\ W' = s\,u - c\,W \\ c = \frac{1 - \gamma^2}{1 + \gamma^2}, \quad s = \frac{2\,\gamma}{1 + \gamma^2} \\ \gamma^2 = \tfrac25 \end{gathered}`,
    symbols: [
      { tex: "u, u'", key: "superball_u", unit: "m/s" },
      { tex: "W, W'", key: "superball_W", unit: "m/s" },
      { tex: "c, s", key: "superball_cs" },
      { tex: String.raw`\gamma`, key: "superball_gamma" },
    ],
  },
  energy: {
    tex: String.raw`\begin{gathered} E = \tfrac{m}{2}\,(v^2 + w^2 + \tfrac25 R^2\omega^2) \\ {} + m\,g\,y, \qquad \frac{E'}{E} = 1 \end{gathered}`,
    symbols: [
      { tex: "E, E'", key: "superball_E", unit: "J" },
      { tex: "m", key: "superball_m", unit: "kg" },
      { tex: "v", key: "superball_v", unit: "m/s" },
      { tex: "w", key: "superball_w", unit: "m/s" },
      { tex: "R", key: "superball_R", unit: "m" },
      { tex: String.raw`\omega`, key: "superball_omega", unit: "1/s" },
      { tex: "g", key: "superball_g", unit: "m/s²" },
      { tex: "y", key: "superball_y", unit: "m" },
    ],
  },
  height: {
    tex: String.raw`\frac{h'}{h} = \left(\frac{w'}{w}\right)^2 = e_y^2`,
    symbols: [
      { tex: "h, h'", key: "superball_h", unit: "m" },
      { tex: "w, w'", key: "superball_w", unit: "m/s" },
      { tex: "e_y", key: "superball_ey" },
    ],
  },
  third: {
    tex: String.raw`\begin{gathered} v' \pm \tfrac25 R\omega' = v \pm \tfrac25 R\omega \\ v'^2 + \tfrac25 (R\omega')^2 = v^2 + \tfrac25 (R\omega)^2 \end{gathered}`,
    symbols: [
      { tex: "v, v'", key: "superball_v", unit: "m/s" },
      { tex: "R", key: "superball_R", unit: "m" },
      { tex: String.raw`\omega, \omega'`, key: "superball_omega", unit: "1/s" },
    ],
  },
});
