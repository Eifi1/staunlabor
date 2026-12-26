import { exhibitChecks } from "../check-types";
import cases from "./lotus.json";

const WAX = { tex: String.raw`\theta`, key: "lotus_theta", unit: "°" };
const SHOWN = { tex: String.raw`\theta^*`, key: "lotus_shown", unit: "°" };
const SHARE = { tex: String.raw`\varphi`, key: "lotus_phi" };
const ROUGH = { tex: "r", key: "lotus_r" };
const WIDTH = { tex: "w", key: "lotus_w", unit: "m" };
const GAMMA = { tex: String.raw`\gamma`, key: "lotus_gamma", unit: "N/m" };
const WORK = { tex: String.raw`\Delta\gamma`, key: "lotus_work", unit: "N/m" };
const REAL = { tex: String.raw`\sigma`, key: "lotus_sigma" };

export const CHECKS = exhibitChecks(cases, {
  tops: {
    tex: String.raw`\cos\theta^* = \varphi\,(\cos\theta + 1) - 1`,
    symbols: [SHOWN, SHARE, WAX],
  },
  soaked: {
    tex: String.raw`\cos\theta^* = r\,\cos\theta`,
    symbols: [SHOWN, ROUGH, WAX],
  },
  air: {
    tex: String.raw`r > \frac{1 - \varphi}{-\cos\theta} + \varphi`,
    symbols: [ROUGH, SHARE, WAX],
  },
  dust: {
    tex: String.raw`F_S = 1.1\,\frac{w\,\sigma^2\,\Delta\gamma^2}{k}`,
    symbols: [{ tex: "F_S", key: "lotus_FS", unit: "N" }, WIDTH, REAL, WORK, { tex: "k", key: "lotus_k", unit: "N/m" }],
  },
  edge: {
    tex: String.raw`F_K = \frac{6}{\pi^3}\,a\,\varphi\,\ln\frac{\pi}{\varphi}\;\gamma\,w`,
    symbols: [{ tex: "F_K", key: "lotus_FK", unit: "N" }, { tex: "a", key: "lotus_a" }, SHARE, GAMMA, WIDTH],
  },
  grain: {
    tex: String.raw`\frac{\tfrac{3}{2}\,\pi\,R\,\sigma\,\Delta\gamma}{2\,\pi\,R\,\gamma}`,
    symbols: [{ tex: "R", key: "lotus_R", unit: "m" }, REAL, WORK, GAMMA],
  },
});
