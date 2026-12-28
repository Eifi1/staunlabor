import { exhibitChecks } from "../check-types";
import cases from "./jumpoff.json";

const ESCAPE = { tex: "v_e", key: "jumpoff_ve", unit: "m/s" };
const RADIUS = { tex: "R", key: "jumpoff_R", unit: "m" };
const NEWTON = { tex: "G", key: "jumpoff_G", unit: "m³/(kg·s²)" };
const DENSITY = { tex: String.raw`\rho`, key: "jumpoff_rho", unit: "kg/m³" };
const SPEED = { tex: "v", key: "jumpoff_v", unit: "m/s" };
const PULL = { tex: String.raw`\mu`, key: "jumpoff_mu", unit: "m³/s²" };
const INVERSE = { tex: "w", key: "jumpoff_w", unit: "1/m" };

const ESCAPES = {
  tex: String.raw`v_e = R\,\sqrt{\tfrac{8\pi}{3}\,G\,\rho}`,
  symbols: [ESCAPE, RADIUS, NEWTON, DENSITY],
};

export const CHECKS = exhibitChecks(cases, {
  earth: ESCAPES,
  deimos: ESCAPES,
  salute: {
    tex: String.raw`T \approx \frac{2\,v}{g_\text{M}}`,
    symbols: [
      { tex: "T", key: "jumpoff_T", unit: "s" },
      SPEED,
      { tex: String.raw`g_\text{M}`, key: "jumpoff_gM", unit: "m/s²" },
    ],
  },
  textbook: {
    tex: String.raw`D = \frac{2\,\sqrt{2\,g\,h}}{\sqrt{\tfrac{8\pi}{3}\,G\,\rho}}`,
    symbols: [
      { tex: "D", key: "jumpoff_D", unit: "m" },
      { tex: "g", key: "jumpoff_g", unit: "m/s²" },
      { tex: "h", key: "jumpoff_h", unit: "m" },
      NEWTON,
      DENSITY,
    ],
  },
  top: {
    tex: String.raw`\begin{gathered}w = \frac{1}{R} - \frac{v^2}{2\mu} \\ H = \frac{1}{w} - R\end{gathered}`,
    symbols: [INVERSE, RADIUS, SPEED, PULL, { tex: "H", key: "jumpoff_H", unit: "m" }],
  },
  back: {
    tex: String.raw`\begin{gathered}t(x) = \frac{a(x)}{\sqrt{2\mu\,w^3}} \\ a(x) = \arcsin\sqrt{wx} \\ {} - \sqrt{wx\,(1 - wx)} \\ T = 2\left(t(1/w) - t(R)\right)\end{gathered}`,
    symbols: [
      { tex: "t(x)", key: "jumpoff_tx", unit: "s" },
      { tex: "a(x)", key: "jumpoff_ax" },
      { tex: "x", key: "jumpoff_x", unit: "m" },
      INVERSE,
      PULL,
      RADIUS,
      { tex: "T", key: "jumpoff_T", unit: "s" },
    ],
  },
});
