import { exhibitChecks } from "../check-types";
import cases from "./whipcrack.json";

const GAIN = { tex: String.raw`\gamma`, key: "whipcrack_gamma" };
const V = { tex: "v", key: "whipcrack_v", unit: "m/s" };
const V0 = { tex: "v_0", key: "whipcrack_v0", unit: "m/s" };
const LEFT = { tex: "x", key: "whipcrack_x", unit: "m" };
const LENGTH = { tex: "L", key: "whipcrack_L", unit: "m" };
const HEIGHT = { tex: "h", key: "whipcrack_h", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  mach: {
    tex: String.raw`\frac{v}{c} = 2 , \qquad \frac{v}{2} = c`,
    symbols: [V, { tex: "c", key: "whipcrack_c", unit: "m/s" }],
  },
  even_rod: {
    tex: String.raw`2 \le \gamma \le 3, \qquad h = \tfrac{1}{10}\,L`,
    symbols: [GAIN, HEIGHT, LENGTH],
  },
  thin_rod: {
    tex: String.raw`\begin{gathered} \gamma \approx 9 \\ \frac{A_1}{A_0} = \tfrac{1}{20}, \quad h = \tfrac{1}{10}\,L \end{gathered}`,
    symbols: [GAIN, { tex: "A_0,\\ A_1", key: "whipcrack_A", unit: "m²" }, HEIGHT, LENGTH],
  },
  quarter: {
    tex: String.raw`v = v_0\sqrt{\frac{M}{m}}, \qquad \frac{m}{M} = \tfrac{1}{4}`,
    symbols: [V, V0, { tex: "m", key: "whipcrack_m", unit: "kg" }, { tex: "M", key: "whipcrack_M", unit: "kg" }],
  },
  cone: {
    tex: String.raw`\frac{m}{M} = \frac{\int_0^{x} r^2\,dy}{\int_0^{L} r^2\,dy}, \qquad x = \tfrac{1}{2}L`,
    symbols: [
      { tex: "m", key: "whipcrack_m", unit: "kg" },
      { tex: "M", key: "whipcrack_M", unit: "kg" },
      { tex: "r", key: "whipcrack_r" },
      { tex: "y", key: "whipcrack_y", unit: "m" },
      LEFT,
      LENGTH,
    ],
  },
  clock: {
    tex: String.raw`t = \frac{4L}{3v_0}\left[1 - \left(\frac{h}{L}\right)^{3/2}\right]`,
    symbols: [{ tex: "t", key: "whipcrack_t", unit: "s" }, LENGTH, V0, HEIGHT],
  },
});
