import { exhibitChecks } from "../check-types";
import cases from "./worldmap.json";

export const CHECKS = exhibitChecks(cases, {
  scale: {
    tex: String.raw`k = \frac{1}{\cos\varphi}`,
    symbols: [
      { tex: "k", key: "worldmap_k" },
      { tex: String.raw`\varphi`, key: "worldmap_phi", unit: "°" },
    ],
  },
  area: {
    tex: String.raw`s = \frac{1}{\cos^2\varphi}`,
    symbols: [
      { tex: "s", key: "worldmap_s" },
      { tex: String.raw`\varphi`, key: "worldmap_phi", unit: "°" },
    ],
  },
  africa: {
    tex: String.raw`n = \frac{A_{\text{A}}}{A_{\text{G}}}`,
    symbols: [
      { tex: "n", key: "worldmap_n" },
      { tex: String.raw`A_{\text{A}}`, key: "worldmap_AA", unit: "km²" },
      { tex: String.raw`A_{\text{G}}`, key: "worldmap_AG", unit: "km²" },
    ],
  },
  stretch: {
    tex: String.raw`v = \frac{a}{b}`,
    symbols: [
      { tex: "v", key: "worldmap_v" },
      { tex: "a", key: "worldmap_a" },
      { tex: "b", key: "worldmap_b" },
    ],
  },
  great: {
    tex: String.raw`\cos c = \sin\varphi_1\sin\varphi_2 + \cos\varphi_1\cos\varphi_2\cos\Delta\lambda, \quad d = R\,c`,
    symbols: [
      { tex: "d", key: "worldmap_d", unit: "km" },
      { tex: "c", key: "worldmap_c", unit: "rad" },
      { tex: String.raw`\varphi_1,\ \varphi_2`, key: "worldmap_phi12", unit: "°" },
      { tex: String.raw`\Delta\lambda`, key: "worldmap_dlam", unit: "°" },
      { tex: "R", key: "worldmap_R", unit: "km" },
    ],
  },
  rhumb: {
    tex: String.raw`\ell = \frac{R\,\lvert\Delta\varphi\rvert}{\lvert\cos\beta\rvert}`,
    symbols: [
      { tex: String.raw`\ell`, key: "worldmap_l", unit: "km" },
      { tex: String.raw`\Delta\varphi`, key: "worldmap_dphi", unit: "rad" },
      { tex: String.raw`\beta`, key: "worldmap_beta", unit: "°" },
      { tex: "R", key: "worldmap_R", unit: "km" },
    ],
  },
});
