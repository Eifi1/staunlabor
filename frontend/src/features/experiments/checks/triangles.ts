import { exhibitChecks } from "../check-types";
import cases from "./triangles.json";

export const CHECKS = exhibitChecks(cases, {
  parallel: {
    tex: String.raw`\frac{a'}{s} = \frac{d}{H}, \qquad a' = 0.40\ \text{m}\cdot\frac{1\ \text{m}}{2\ \text{m}}`,
    symbols: [
      { tex: "a'", key: "tri_cut", unit: "m" },
      { tex: "s", key: "tri_side", unit: "m" },
      { tex: "d", key: "tri_d", unit: "m" },
      { tex: "H", key: "tri_H", unit: "m" },
    ],
  },
  grunert: {
    tex: String.raw`A_4 v^4 + A_3 v^3 + A_2 v^2 + A_1 v + A_0 = 0, \quad u = \frac{(K - 1)\,v^2 - 2K\cos\beta\,v + 1 + K}{2\,(\cos\gamma - v\cos\alpha)}, \quad s_1^2 = \frac{b^2}{1 + v^2 - 2v\cos\beta}, \quad K = \frac{a^2 - c^2}{b^2}`,
    symbols: [
      { tex: "u, v", key: "tri_uv" },
      { tex: "A_0 \\ldots A_4", key: "tri_A" },
      { tex: "K", key: "tri_K" },
      { tex: "s_1", key: "tri_s1", unit: "m" },
      { tex: "a, b, c", key: "tri_abc", unit: "m" },
      { tex: String.raw`\alpha, \beta, \gamma`, key: "tri_angles", unit: "°" },
    ],
  },
  two_poses: {
    tex: String.raw`N = \#\bigl\{v > 0 : A_4 v^4 + A_3 v^3 + A_2 v^2 + A_1 v + A_0 = 0,\ 0 < s_1, s_2, s_3 \le \ell\bigr\}`,
    symbols: [
      { tex: "N", key: "tri_N" },
      { tex: "v", key: "tri_uv" },
      { tex: "A_0 \\ldots A_4", key: "tri_A" },
      { tex: "s_1, s_2, s_3", key: "tri_s", unit: "m" },
      { tex: String.raw`\ell`, key: "tri_ell", unit: "m" },
    ],
  },
  four_poses: {
    tex: String.raw`s_2 = s_3 = \ell: \quad s_1^2 - 2\ell\cos\theta\, s_1 - \ell^2\,(1 - 2\cos\theta) = 0 \;\Rightarrow\; s_1 = \ell \ \text{or}\ s_1 = (2\cos\theta - 1)\,\ell`,
    symbols: [
      { tex: "s_1, s_2, s_3", key: "tri_s", unit: "m" },
      { tex: String.raw`\ell`, key: "tri_ell", unit: "m" },
      { tex: String.raw`\theta`, key: "tri_theta", unit: "°" },
    ],
  },
  cross_ratio: {
    tex: String.raw`(A', B'; M', Q') = (A, B; M, Q) = \frac{\overline{AM}\cdot\overline{BQ}}{\overline{BM}\cdot\overline{AQ}} = \frac{\tfrac12\cdot(-\tfrac34)}{(-\tfrac12)\cdot\tfrac14} = 3`,
    symbols: [
      { tex: "A, B", key: "tri_AB" },
      { tex: "M, Q", key: "tri_MQ" },
      { tex: "A', B', M', Q'", key: "tri_primes" },
      { tex: String.raw`\overline{AM}, \ldots`, key: "tri_signed", unit: "m" },
    ],
  },
  midpoint: {
    tex: String.raw`t' = \frac{z_B}{z_A + z_B} = \frac{s_B}{s_A + s_B}, \qquad z = s\,\frac{H}{\ell}`,
    symbols: [
      { tex: "t'", key: "tri_t" },
      { tex: "z_A, z_B", key: "tri_z", unit: "m" },
      { tex: "s_A, s_B", key: "tri_sAB", unit: "m" },
      { tex: "H", key: "tri_H", unit: "m" },
      { tex: String.raw`\ell`, key: "tri_ell", unit: "m" },
    ],
  },
});
