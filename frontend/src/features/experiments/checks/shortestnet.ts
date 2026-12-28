import { exhibitChecks } from "../check-types";
import cases from "./shortestnet.json";

const L = { tex: "L", key: "shortestnet_L", unit: "km" };
const l = { tex: "l", key: "shortestnet_l", unit: "km" };
const k = { tex: "k", key: "shortestnet_k", unit: "km" };
const a = { tex: "a", key: "shortestnet_a", unit: "km" };
const c = { tex: "c", key: "shortestnet_c", unit: "km" };
const n = { tex: "n", key: "shortestnet_n" };
const theta = { tex: String.raw`\theta`, key: "shortestnet_theta", unit: "°" };

const REST = {
  tex: String.raw`\begin{aligned} L &= \frac{4 \cdot \frac{c}{2}}{\sin 60^\circ} + a - \frac{2 \cdot \frac{c}{2}}{\tan 60^\circ} \\ &= a + \sqrt{3}\,c \end{aligned}`,
  symbols: [L, a, c],
};

export const CHECKS = exhibitChecks(cases, {
  square: { tex: String.raw`L = l + \sqrt{3}\,k`, symbols: [L, l, k] },
  sides: { tex: String.raw`L = l + 2\,k`, symbols: [L, l, k] },
  angle: { tex: String.raw`2\cos\theta = 1`, symbols: [theta] },
  trap: REST,
  turn: REST,
  count: { tex: String.raw`Z = 1 \cdot 3 \cdot 5 \cdots (2n - 5)`, symbols: [{ tex: "Z", key: "shortestnet_Z" }, n] },
});
