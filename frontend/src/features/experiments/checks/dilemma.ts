import { exhibitChecks } from "../check-types";
import cases from "./dilemma.json";

export const CHECKS = exhibitChecks(cases, {
  invade: {
    tex: String.raw`\bar u = (1 - w)\left(T + \frac{wP}{1 - w}\right) = R, \qquad w = \frac{T - R}{T - P} = \frac{1}{2}, \quad T = 5,\ R = 3,\ P = 1`,
    symbols: [
      { tex: String.raw`\bar u`, key: "dilemma_u" },
      { tex: "w", key: "dilemma_w" },
      { tex: "T", key: "dilemma_T" },
      { tex: "R", key: "dilemma_R" },
      { tex: "P", key: "dilemma_P" },
    ],
  },
  echo: {
    tex: String.raw`\bar u = \frac{R + S + T + P}{4}, \qquad \varepsilon = 0.05, \quad w = 0.9999`,
    symbols: [
      { tex: String.raw`\bar u`, key: "dilemma_u_tft" },
      { tex: "R", key: "dilemma_R" },
      { tex: "S", key: "dilemma_S" },
      { tex: "T", key: "dilemma_T" },
      { tex: "P", key: "dilemma_P" },
      { tex: String.raw`\varepsilon`, key: "dilemma_eps" },
      { tex: "w", key: "dilemma_w" },
    ],
  },
  repair: {
    tex: String.raw`\bar u = R + \varepsilon\,(T + 2P + S - 4R), \qquad \varepsilon = 0.01, \quad w = 0.9999`,
    symbols: [
      { tex: String.raw`\bar u`, key: "dilemma_u_wsls" },
      { tex: "R", key: "dilemma_R" },
      { tex: "T", key: "dilemma_T" },
      { tex: "P", key: "dilemma_P" },
      { tex: "S", key: "dilemma_S" },
      { tex: String.raw`\varepsilon`, key: "dilemma_eps" },
    ],
  },
  exploited: {
    tex: String.raw`\bar u = \frac{P + T}{2}, \qquad \varepsilon = 0, \quad w = 0.9999`,
    symbols: [
      { tex: String.raw`\bar u`, key: "dilemma_u_alld" },
      { tex: "P", key: "dilemma_P" },
      { tex: "T", key: "dilemma_T" },
    ],
  },
  generous: {
    tex: String.raw`g = \min\left\{1 - \frac{T - R}{R - S},\ \frac{R - P}{T - P}\right\}, \qquad T = 5,\ R = 3,\ P = 1,\ S = 0`,
    symbols: [
      { tex: "g", key: "dilemma_g" },
      { tex: "T", key: "dilemma_T" },
      { tex: "R", key: "dilemma_R" },
      { tex: "P", key: "dilemma_P" },
      { tex: "S", key: "dilemma_S" },
    ],
  },
  one_shot: {
    tex: String.raw`p^* = p\,\frac{V}{\bar V}, \qquad p = \frac{1}{7}, \quad V = \frac{29}{7}, \quad \bar V = \frac{134.25}{49}`,
    symbols: [
      { tex: "p^*", key: "dilemma_pstar" },
      { tex: "p", key: "dilemma_p" },
      { tex: "V", key: "dilemma_V" },
      { tex: String.raw`\bar V`, key: "dilemma_Vbar" },
    ],
  },
});
