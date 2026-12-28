import { exhibitChecks } from "../check-types";
import cases from "./dambreak.json";

const g = { tex: "g", key: "dambreak_g", unit: "m/s²" };
const h0 = { tex: "h_0", key: "dambreak_h0", unit: "m" };
const t = { tex: "t", key: "dambreak_t", unit: "s" };
const c = { tex: "c", key: "dambreak_c", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  front: {
    tex: String.raw`u_F = 2\sqrt{g\,h_0}`,
    symbols: [{ tex: "u_F", key: "dambreak_uF", unit: "m/s" }, g, h0],
  },
  dip: {
    tex: String.raw`x_D = -\sqrt{g\,h_0}\;t`,
    symbols: [{ tex: "x_D", key: "dambreak_xD", unit: "m" }, g, h0, t],
  },
  wall: {
    tex: String.raw`h_W = \frac{4}{9}\,h_0`,
    symbols: [{ tex: "h_W", key: "dambreak_hW", unit: "m" }, h0],
  },
  flow: {
    tex: String.raw`q = \frac{8}{27}\,h_0\sqrt{g\,h_0}`,
    symbols: [{ tex: "q", key: "dambreak_q", unit: "m²/s" }, h0, g],
  },
  pole: {
    tex: String.raw`\begin{aligned} h &= \frac{h_0}{9}\left(2 - \frac{x}{c\,t}\right)^2 \\ c &= \sqrt{g\,h_0} \end{aligned}`,
    symbols: [{ tex: "h", key: "dambreak_h", unit: "m" }, h0, { tex: "x", key: "dambreak_x", unit: "m" }, c, t, g],
  },
  friction: {
    tex: String.raw`\begin{aligned} T &= t\,\sqrt{\frac{g}{h_0}} = \frac{(2 - v)^3}{24\,c_D\,v^2} \\ \frac{x_s}{h_0} &= \left(\tfrac{3}{2}\,v - 1\right) T \\ &\quad + \frac{(2 - v)^4}{32\,c_D\,v^2} \end{aligned}`,
    symbols: [
      t,
      g,
      h0,
      { tex: "v", key: "dambreak_v" },
      { tex: "c_D", key: "dambreak_cD" },
      { tex: "x_s", key: "dambreak_xs", unit: "m" },
      { tex: "T", key: "dambreak_T" },
    ],
  },
});
