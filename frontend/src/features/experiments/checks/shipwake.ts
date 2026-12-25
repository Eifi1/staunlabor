import { exhibitChecks } from "../check-types";
import cases from "./shipwake.json";

const SPEED = { tex: "v", key: "shipwake_v", unit: "m/s" };
const GRAVITY = { tex: "g", key: "shipwake_g", unit: "m/s²" };
const LONGEST = { tex: String.raw`\lambda_g`, key: "shipwake_lg", unit: "m" };
const RATIO = { tex: String.raw`\mathrm{Fr}`, key: "shipwake_Fr" };

export const CHECKS = exhibitChecks(cases, {
  edge: {
    tex: String.raw`\alpha = \arcsin\frac{1}{3} = \arctan\frac{1}{\sqrt{8}}`,
    symbols: [{ tex: String.raw`\alpha`, key: "shipwake_alpha", unit: "°" }],
  },
  behind: { tex: String.raw`\lambda_g = \frac{2\pi v^2}{g}`, symbols: [LONGEST, SPEED, GRAVITY] },
  crests: {
    tex: String.raw`\lambda = \frac{2}{3}\,\lambda_g`,
    symbols: [{ tex: String.raw`\lambda`, key: "shipwake_l", unit: "m" }, LONGEST],
  },
  sum: {
    tex: String.raw`\begin{gathered} \zeta = \frac{\int P(K)\,\sin\psi\,\cos^{-4}\theta\,\mathrm{d}\theta}{\int P(K)\,\cos^{-4}\theta\,\mathrm{d}\theta} \\ \psi = \frac{K}{b}\,(x\cos\theta - y\sin\theta) \\ K = \frac{1}{\mathrm{Fr}^2\cos^2\theta}, \quad P = e^{-K^2/4\pi^2} \end{gathered}`,
    symbols: [
      { tex: String.raw`\zeta`, key: "shipwake_zeta" },
      { tex: String.raw`\theta`, key: "shipwake_theta", unit: "rad" },
      { tex: String.raw`\psi`, key: "shipwake_psi", unit: "rad" },
      { tex: "K", key: "shipwake_K" },
      { tex: "P", key: "shipwake_P" },
      { tex: "b", key: "shipwake_b", unit: "m" },
      { tex: "x", key: "shipwake_x", unit: "m" },
      { tex: "y", key: "shipwake_y", unit: "m" },
      RATIO,
    ],
  },
  plateau: {
    tex: String.raw`\varphi = 18.6^\circ \pm 1.8^\circ`,
    symbols: [{ tex: String.raw`\varphi`, key: "shipwake_phi", unit: "°" }],
  },
  fast: {
    tex: String.raw`\varphi = \frac{1}{40^{1/4}\,\sqrt{\pi}}\,\frac{1}{\mathrm{Fr}}`,
    symbols: [{ tex: String.raw`\varphi`, key: "shipwake_phi", unit: "rad" }, RATIO],
  },
});
