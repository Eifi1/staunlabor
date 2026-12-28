import { exhibitChecks } from "../check-types";
import cases from "./corridor.json";

const SEEN = { tex: "V", key: "corridor_V" };
const INDEX = { tex: "i", key: "corridor_i" };
const FAR = { tex: "b", key: "corridor_b", unit: "m" };
const NEAR = { tex: "a", key: "corridor_a", unit: "m" };
const EDGES = { tex: "V_1", key: "corridor_V1" };
const TILES = { tex: "V_2", key: "corridor_V2" };

export const CHECKS = exhibitChecks(cases, {
  word: { tex: String.raw`V = \frac{b}{a} = \frac{9}{3}`, symbols: [SEEN, FAR, NEAR] },
  index: {
    tex: String.raw`i = \frac{\log V}{\log (b/a)} = \frac{\log 1.17}{\log 3}`,
    symbols: [INDEX, SEEN, FAR, NEAR],
  },
  half: { tex: String.raw`V = \left(\frac{b}{a}\right)^{1/2} = \sqrt{3}`, symbols: [SEEN, FAR, NEAR] },
  bare: { tex: String.raw`V = \left(\frac{b}{a}\right)^{0} = 1`, symbols: [SEEN, FAR, NEAR] },
  cues: {
    tex: String.raw`\begin{aligned} V &= V_0 \cdot V_1 \cdot V_2 \\ &= 1.013 \cdot \frac{1.072}{1.013} \cdot \frac{1.049}{1.013} \end{aligned}`,
    symbols: [SEEN, { tex: "V_0", key: "corridor_V0" }, EDGES, TILES],
  },
  earlier: {
    tex: String.raw`\begin{aligned} V &= V_1 \cdot V_2 \\ &= 1.1 \cdot 1.2 \end{aligned}`,
    symbols: [SEEN, EDGES, TILES],
  },
});
