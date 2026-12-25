import { exhibitChecks, type CheckFormula } from "../check-types";
import cases from "./rupert.json";

/** Steininger and Yurkevich's Nieuwland number of a passage, for each solid's published one. */
const RUPERT_PASSAGE: CheckFormula = {
  tex: String.raw`\mu^* = \max\bigl\{\mu : \bigl(T_{x,y}\circ R_\alpha \circ M_{\theta_1,\varphi_1}\bigr)(\mu P) \subset M_{\theta_2,\varphi_2}(P)^\circ\bigr\}, \qquad M_{\theta,\varphi} = \begin{pmatrix}-\sin\theta & \cos\theta & 0\\ -\cos\theta\cos\varphi & -\sin\theta\cos\varphi & \sin\varphi\end{pmatrix}`,
  symbols: [
    { tex: String.raw`\mu^*`, key: "rup_mu" },
    { tex: "P", key: "rup_P" },
    { tex: "x, y", key: "rup_shift" },
    { tex: String.raw`\alpha`, key: "rup_alpha", unit: "rad" },
    { tex: String.raw`\theta_1, \varphi_1`, key: "rup_copy", unit: "rad" },
    { tex: String.raw`\theta_2, \varphi_2`, key: "rup_tunnel", unit: "rad" },
    { tex: String.raw`(\ldots)^\circ`, key: "rup_interior" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  hexagon: {
    tex: String.raw`a = \sqrt{\tfrac23}\;k, \qquad \frac{a}{k} = \sqrt{\tfrac23} = 0.81650`,
    symbols: [
      { tex: "a", key: "rup_hex_side" },
      { tex: "k", key: "rup_edge" },
    ],
  },
  wallis: {
    tex: String.raw`s_W = \bigl(\sqrt6 - \sqrt2\bigr)\,k = 1.03528\,k`,
    symbols: [
      { tex: "s_W", key: "rup_sW" },
      { tex: "k", key: "rup_edge" },
    ],
  },
  nieuwland: {
    tex: String.raw`s_N = \sqrt{\bigl(\tfrac34 k\bigr)^2 + \bigl(\tfrac34 k\bigr)^2} = \frac{3\sqrt2}{4}\,k = 1.06066\,k`,
    symbols: [
      { tex: "s_N", key: "rup_sN" },
      { tex: "k", key: "rup_edge" },
    ],
  },
  tetrahedron: RUPERT_PASSAGE,
  octahedron: RUPERT_PASSAGE,
  dodecahedron: RUPERT_PASSAGE,
});
