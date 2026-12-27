import { exhibitChecks } from "../check-types";
import cases from "./fastestslide.json";
import { G } from "./symbols";

const TIME = { tex: "T", key: "fastestslide_T", unit: "s" };
const RADIUS = { tex: "r", key: "fastestslide_r", unit: "m" };
const DROP = { tex: "H", key: "fastestslide_H", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  level: {
    tex: String.raw`T = \frac{\pi}{2}\sqrt{\frac{2 \cdot 2r}{g}} = \pi\sqrt{\frac{r}{g}}`,
    symbols: [TIME, RADIUS, G],
  },
  midway: {
    tex: String.raw`\begin{gathered} x = r\,(\varphi - \sin\varphi) \\ \varphi = t\,\sqrt{\frac{g}{r}} \end{gathered}`,
    symbols: [
      { tex: "x", key: "fastestslide_x", unit: "m" },
      RADIUS,
      { tex: String.raw`\varphi`, key: "fastestslide_phi", unit: "rad" },
      { tex: "t", key: "fastestslide_t", unit: "s" },
      G,
    ],
  },
  way: {
    tex: String.raw`S = \frac{8r}{2}`,
    symbols: [{ tex: "S", key: "fastestslide_S", unit: "m" }, RADIUS],
  },
  galileo: {
    tex: String.raw`T = K\!\left(\sin\frac{90^\circ}{2}\right)\sqrt{\frac{H}{g}}`,
    symbols: [TIME, { tex: "K", key: "fastestslide_K" }, DROP, G],
  },
  straight: {
    tex: String.raw`T = \frac{2\sqrt{D^2 + H^2}}{\sqrt{2gH}}`,
    symbols: [TIME, { tex: "D", key: "fastestslide_D", unit: "m" }, DROP, G],
  },
  price: {
    tex: String.raw`p = \frac{1}{\sqrt{2g\,h_{\max}}}`,
    symbols: [
      { tex: "p", key: "fastestslide_p", unit: "s/m" },
      G,
      { tex: String.raw`h_{\max}`, key: "fastestslide_hmax", unit: "m" },
    ],
  },
});
