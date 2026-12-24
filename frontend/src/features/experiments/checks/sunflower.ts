import { exhibitChecks } from "../check-types";
import cases from "./sunflower.json";

export const CHECKS = exhibitChecks(cases, {
  golden: {
    tex: String.raw`\alpha = 360^\circ \left(1 - \frac{1}{\varphi}\right) = 180^\circ \left(3 - \sqrt{5}\right)`,
    symbols: [
      { tex: String.raw`\alpha`, key: "sunflower_alpha", unit: "°" },
      { tex: String.raw`\varphi`, key: "sunflower_phi" },
    ],
  },
  rim: {
    tex: String.raw`Z = 34 + 55`,
    symbols: [{ tex: "Z", key: "sunflower_Z" }],
  },
  lucas: {
    tex: String.raw`Z = L_8 + L_9 = L_{10}, \qquad L_{k+1} = L_k + L_{k-1}, \quad L_1 = 1, \; L_2 = 3`,
    symbols: [
      { tex: "Z", key: "sunflower_Z" },
      { tex: "L_k", key: "sunflower_Lk" },
    ],
  },
  even: {
    tex: String.raw`\frac{d}{d_0} = \sqrt{\frac{2\pi / \sqrt{5}}{2\pi / \sqrt{3}}} = \sqrt[4]{\frac{3}{5}}`,
    symbols: [
      { tex: "d", key: "sunflower_d" },
      { tex: "d_0", key: "sunflower_d0" },
    ],
  },
  spokes: {
    tex: String.raw`\frac{d}{d_0} = \sqrt{\frac{193 + 172 - 2 \sqrt{193 \cdot 172}\,\cos(21 \cdot 137.3^\circ)}{2\pi / \sqrt{3}}}`,
    symbols: [
      { tex: "d", key: "sunflower_d" },
      { tex: "d_0", key: "sunflower_d0" },
    ],
  },
  found: {
    tex: String.raw`E(\psi) = \sum_k \frac{1}{d_k^3} \to \min`,
    symbols: [
      { tex: "E", key: "sunflower_E" },
      { tex: String.raw`\psi`, key: "sunflower_psi", unit: "°" },
      { tex: "d_k", key: "sunflower_dk" },
    ],
  },
});
