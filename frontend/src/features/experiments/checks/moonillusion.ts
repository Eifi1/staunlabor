import { exhibitChecks } from "../check-types";
import cases from "./moonillusion.json";

const WIDTH = String.raw`w = 2\,\arcsin\frac{r}{D}`;
const WIDTH_SYMBOLS = [
  { tex: "w", key: "moonillusion_w", unit: "′" },
  { tex: "r", key: "moonillusion_r", unit: "km" },
  { tex: "D", key: "moonillusion_D", unit: "km" },
];

export const CHECKS = exhibitChecks(cases, {
  overhead: { tex: WIDTH, symbols: WIDTH_SYMBOLS },
  nearest: { tex: WIDTH, symbols: WIDTH_SYMBOLS },
  farther: {
    tex: String.raw`\frac{D}{d - R} - 1`,
    symbols: [
      { tex: "D", key: "moonillusion_D", unit: "km" },
      { tex: "d", key: "moonillusion_d", unit: "km" },
      { tex: "R", key: "moonillusion_R", unit: "km" },
    ],
  },
  lift: {
    tex: String.raw`B = \cot\!\left(a + \frac{7.31}{a + 4.4}\right)`,
    symbols: [
      { tex: "B", key: "moonillusion_B", unit: "′" },
      { tex: "a", key: "moonillusion_a", unit: "°" },
    ],
  },
  squash: {
    tex: "w - h",
    symbols: [
      { tex: "w", key: "moonillusion_w", unit: "′" },
      { tex: "h", key: "moonillusion_h", unit: "′" },
    ],
  },
  cover: {
    tex: String.raw`\frac{c}{2\,L} = \frac{r}{\sqrt{D^2 - r^2}}`,
    symbols: [
      { tex: "c", key: "moonillusion_c", unit: "mm" },
      { tex: "L", key: "moonillusion_L", unit: "mm" },
      { tex: "r", key: "moonillusion_r", unit: "km" },
      { tex: "D", key: "moonillusion_D", unit: "km" },
    ],
  },
});
