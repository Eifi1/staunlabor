import { exhibitChecks } from "../check-types";
import cases from "./bonfire.json";

const ARRIVES = { tex: "q", key: "bonfire_q", unit: "W/m²" };
const EMITS = { tex: "E", key: "bonfire_E", unit: "W/m²" };
const VIEW = { tex: "F", key: "bonfire_F" };
const WIDTH = { tex: "D", key: "bonfire_D", unit: "m" };
const FLAME = { tex: "L", key: "bonfire_L", unit: "m" };
const HEAT = { tex: "Q", key: "bonfire_Q", unit: "W" };
const LOSS = { tex: "V", key: "bonfire_V", unit: "W/m²" };
const SKIN = { tex: String.raw`\varepsilon`, key: "bonfire_eps" };

export const CHECKS = exhibitChecks(cases, {
  crib: {
    tex: String.raw`\begin{gathered} q = F\,E \\ E = \frac{\chi\,Q}{\pi D L + \pi D^2/4} \end{gathered}`,
    symbols: [ARRIVES, VIEW, EMITS, { tex: String.raw`\chi`, key: "bonfire_chi" }, HEAT, WIDTH, FLAME],
  },
  flame: { tex: String.raw`L = -1.02\,D + 0.0148\,Q^{2/5}`, symbols: [FLAME, WIDTH, HEAT] },
  wind: {
    tex: String.raw`V_L = 10.3\,v^{0.6}\,(T_H - T_L)`,
    symbols: [
      { tex: "V_L", key: "bonfire_VL", unit: "W/m²" },
      { tex: "v", key: "bonfire_v", unit: "m/s" },
      { tex: "T_H", key: "bonfire_TH", unit: "K" },
      { tex: "T_L", key: "bonfire_TL", unit: "K" },
    ],
  },
  far: {
    tex: String.raw`q \approx E\,\frac{D\,L}{\pi\,d^2}`,
    symbols: [ARRIVES, EMITS, WIDTH, FLAME, { tex: "d", key: "bonfire_d", unit: "m" }],
  },
  edge: {
    tex: String.raw`\cos\varphi = \frac{V}{\varepsilon\,q}`,
    symbols: [{ tex: String.raw`\varphi`, key: "bonfire_phi", unit: "°" }, LOSS, SKIN, ARRIVES],
  },
  turning: {
    tex: String.raw`\bar{B} \approx \frac{\varepsilon\,q}{\pi} - V`,
    symbols: [{ tex: String.raw`\bar{B}`, key: "bonfire_B", unit: "W/m²" }, SKIN, ARRIVES, LOSS],
  },
});
