import { exhibitChecks } from "../check-types";
import cases from "./conway.json";

export const CHECKS = exhibitChecks(cases, {
  glider: {
    tex: String.raw`v = \frac{d}{p}\, c, \qquad d = 1,\ p = 4:\ v = \tfrac{1}{4}\, c = 0.25\, c`,
    symbols: [
      { tex: "v", key: "conway_v" },
      { tex: "d", key: "conway_d" },
      { tex: "p", key: "conway_p" },
      { tex: "c", key: "conway_c" },
    ],
  },
  rpentomino: {
    tex: String.raw`N(t + 1) = N(t) = 116 \quad \forall\, t \ge t_0 = 1103`,
    symbols: [
      { tex: "N", key: "conway_N" },
      { tex: "t", key: "conway_t" },
      { tex: "t_0", key: "conway_t0" },
    ],
  },
  pi: {
    tex: String.raw`P_{t+2} = P_t \quad \forall\, t \ge t_0 = 173, \qquad N = 5 \cdot 3 + 6 \cdot 4 + 2 \cdot 8 = 55`,
    symbols: [
      { tex: "P_t", key: "conway_P" },
      { tex: "t", key: "conway_t" },
      { tex: "t_0", key: "conway_t0" },
      { tex: "N", key: "conway_N" },
    ],
  },
  pulsar: {
    tex: String.raw`P_{t+3} = P_t \quad \forall\, t \ge t_0 = 32, \qquad N = 48,\ 56,\ 72`,
    symbols: [
      { tex: "P_t", key: "conway_P" },
      { tex: "t", key: "conway_t" },
      { tex: "t_0", key: "conway_t0" },
      { tex: "N", key: "conway_N" },
    ],
  },
  gun: {
    tex: String.raw`N(t + p) = N(t) + 5, \qquad p = 30`,
    symbols: [
      { tex: "N", key: "conway_N" },
      { tex: "t", key: "conway_t" },
      { tex: "p", key: "conway_p" },
    ],
  },
  soup: {
    tex: String.raw`\rho = \frac{N}{W \cdot H} \ \longrightarrow\ \rho^{*} = 0.02872 \pm 0.00001`,
    symbols: [
      { tex: String.raw`\rho`, key: "conway_rho" },
      { tex: "N", key: "conway_N" },
      { tex: "W, H", key: "conway_WH" },
      { tex: String.raw`\rho^{*}`, key: "conway_rhostar" },
    ],
  },
});
