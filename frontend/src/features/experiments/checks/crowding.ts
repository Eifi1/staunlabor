import { exhibitChecks } from "../check-types";
import cases from "./crowding.json";

export const CHECKS = exhibitChecks(cases, {
  half: {
    tex: String.raw`b = \frac{s_c}{E} = \frac{4^\circ}{8^\circ}`,
    symbols: [
      { tex: "b", key: "crowding_b" },
      { tex: "s_c", key: "crowding_sc", unit: "°" },
      { tex: "E", key: "crowding_E", unit: "°" },
    ],
  },
  across: {
    tex: String.raw`q = \frac{s_q}{s_c} = \frac{2.2^\circ}{4^\circ}`,
    symbols: [
      { tex: "q", key: "crowding_q" },
      { tex: "s_q", key: "crowding_sq", unit: "°" },
      { tex: "s_c", key: "crowding_sc", unit: "°" },
    ],
  },
  size: {
    tex: String.raw`\frac{s_c(h = 0.5^\circ)}{s_c(h = 1^\circ)} = 1`,
    symbols: [
      { tex: "s_c", key: "crowding_sc", unit: "°" },
      { tex: "h", key: "crowding_h", unit: "°" },
    ],
  },
  alone: {
    tex: String.raw`S(4^\circ) = 3 \cdot 5'`,
    symbols: [{ tex: "S", key: "crowding_S", unit: "′" }],
  },
  gaze: {
    tex: String.raw`E_c = \frac{s}{b} = \frac{2.5^\circ}{0.5}`,
    symbols: [
      { tex: "E_c", key: "crowding_Ec", unit: "°" },
      { tex: "s", key: "crowding_s", unit: "°" },
      { tex: "b", key: "crowding_b" },
    ],
  },
  word: {
    tex: String.raw`\begin{aligned} n &= 1 + 2\left\lfloor \frac{1}{b} \right\rfloor \\ &= 1 + 2\left\lfloor \frac{1}{0.24} \right\rfloor \end{aligned}`,
    symbols: [
      { tex: "n", key: "crowding_n" },
      { tex: "b", key: "crowding_b" },
    ],
  },
});
