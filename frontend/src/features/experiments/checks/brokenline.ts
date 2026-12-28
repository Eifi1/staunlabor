import { exhibitChecks } from "../check-types";
import cases from "./brokenline.json";

const OFFSET = { tex: "E", key: "brokenline_E" };
const WIDTH = { tex: "w", key: "brokenline_w" };
const ANGLE = { tex: String.raw`\alpha`, key: "brokenline_alpha", unit: "°" };
const TURN = { tex: String.raw`\delta`, key: "brokenline_delta", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  bricks: {
    tex: String.raw`E = w\left(\cot\alpha - \cot(\alpha + \delta)\right)`,
    symbols: [{ ...OFFSET, unit: "mm" }, { ...WIDTH, unit: "mm" }, ANGLE, TURN],
  },
  large: {
    tex: String.raw`\tan\delta = \frac{E}{2w - E}`,
    symbols: [TURN, { ...OFFSET, unit: "mm" }, { ...WIDTH, unit: "mm" }],
  },
  pointer: {
    tex: String.raw`\begin{aligned} h' &= \frac{l + w}{\tan 48.55^\circ} - l \\ \tan\delta &= \frac{w - h'}{w + h'} \end{aligned}`,
    symbols: [
      TURN,
      { tex: "h'", key: "brokenline_seen", unit: "°" },
      { ...WIDTH, unit: "°" },
      { tex: "l", key: "brokenline_l", unit: "°" },
    ],
  },
  steep: {
    tex: String.raw`\frac{E}{w} = \frac{\sin\delta}{\sin\alpha\;\sin(\alpha + \delta)}`,
    symbols: [OFFSET, WIDTH, ANGLE, TURN],
  },
  small: {
    tex: String.raw`\frac{E}{w} \approx \frac{\pi}{180^\circ}\cdot\frac{\delta}{\sin^2\alpha}`,
    symbols: [OFFSET, WIDTH, ANGLE, TURN],
  },
  tries: {
    tex: String.raw`\Delta = \frac{t\,s}{\sqrt{n}} = \frac{4.303 \cdot 2.7^\circ}{\sqrt{3}}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "brokenline_D", unit: "°" },
      { tex: "t", key: "brokenline_t" },
      { tex: "s", key: "brokenline_s", unit: "°" },
      { tex: "n", key: "brokenline_n" },
    ],
  },
});
