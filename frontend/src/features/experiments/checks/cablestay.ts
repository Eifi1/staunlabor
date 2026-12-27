import { exhibitChecks } from "../check-types";
import cases from "./cablestay.json";

const PRESSURE = { tex: "D", key: "cablestay_D", unit: "N" };
const ROAD = { tex: "w", key: "cablestay_w", unit: "N/m" };
const ARM = { tex: "a", key: "cablestay_a", unit: "m" };
const HEIGHT = { tex: "H", key: "cablestay_H", unit: "m" };
const PIECE = { tex: "P", key: "cablestay_P", unit: "N" };
const ANGLE = { tex: String.raw`\alpha`, key: "cablestay_alpha" };
const MATERIAL = [
  { tex: "v", key: "cablestay_v" },
  { tex: "K", key: "cablestay_K", unit: "N·m" },
  { tex: "F", key: "cablestay_F", unit: "N·m" },
  { tex: "M", key: "cablestay_M", unit: "N·m" },
  ROAD,
  { tex: "L", key: "cablestay_L", unit: "m" },
];
const VOLUME = String.raw`v = \frac{K + \tfrac{1}{2} F + M}{w\,L^2}`;

export const CHECKS = exhibitChecks(cases, {
  deck: {
    tex: String.raw`\frac{D}{2\,w\,a} = \frac{1}{2\,w\,a} \sum_k \frac{P}{\tan\alpha_k}`,
    symbols: [
      PRESSURE,
      ROAD,
      ARM,
      PIECE,
      { tex: String.raw`\alpha_k`, key: "cablestay_alpha" },
      { tex: "k", key: "cablestay_k" },
    ],
  },
  angle: {
    tex: String.raw`T = \frac{P}{\sin\alpha}`,
    symbols: [{ tex: "T", key: "cablestay_T", unit: "N" }, PIECE, ANGLE],
  },
  lever: { tex: String.raw`D\,H = w\,a \cdot \frac{a}{2}`, symbols: [PRESSURE, HEIGHT, ROAD, ARM] },
  harp: { tex: VOLUME, symbols: MATERIAL },
  best: {
    tex: String.raw`\begin{gathered} ${VOLUME} \\ \frac{L}{H} = \frac{4}{\sqrt{3}} \end{gathered}`,
    symbols: [...MATERIAL, HEIGHT],
  },
});
