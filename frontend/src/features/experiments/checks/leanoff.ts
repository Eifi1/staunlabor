import { exhibitChecks } from "../check-types";
import cases from "./leanoff.json";

const LEAN = { tex: String.raw`\mu`, key: "leanoff_mu", unit: "°" };
const SLANT = { tex: String.raw`\varphi`, key: "leanoff_phi", unit: "°" };
const SPEED = { tex: "v", key: "leanoff_v", unit: "m/s" };
const RADIUS = { tex: "r", key: "leanoff_r", unit: "m" };
const GRAVITY = { tex: "g", key: "leanoff_g", unit: "m/s²" };
const TYRE = { tex: "t", key: "leanoff_t", unit: "m" };
const HEIGHT = { tex: "h", key: "leanoff_h", unit: "m" };
const PLACES = [
  { tex: "x", key: "leanoff_x", unit: "m" },
  { tex: "y", key: "leanoff_y", unit: "m" },
  { tex: "M, m", key: "leanoff_M", unit: "kg" },
];

export const CHECKS = exhibitChecks(cases, {
  lean: {
    tex: String.raw`\tan\varphi = \frac{v^2}{g\,r}, \quad \mu = \varphi`,
    symbols: [SLANT, SPEED, GRAVITY, RADIUS, LEAN],
  },
  wide_tyre: {
    tex: String.raw`\mu - \varphi = \arcsin\frac{t\,\sin\varphi}{h - t}`,
    symbols: [LEAN, SLANT, TYRE, HEIGHT],
  },
  narrow_tyre: {
    tex: String.raw`\mu - \varphi = \arcsin\frac{t\,\sin\varphi}{h - t}`,
    symbols: [LEAN, SLANT, TYRE, HEIGHT],
  },
  grip: {
    tex: String.raw`v = \sqrt{1.2\,g\,r}`,
    symbols: [SPEED, GRAVITY, RADIUS],
  },
  hang: {
    tex: String.raw`\begin{aligned} & M g\,x_M + m g\,x_m \\ &\quad = \frac{v^2}{r}\,(M\,y_M + m\,y_m) \end{aligned}`,
    symbols: [...PLACES, GRAVITY, SPEED, RADIUS],
  },
  faster: {
    tex: String.raw`\frac{v^2}{r} = g\,\frac{M\,x_M + m\,x_m}{M\,y_M + m\,y_m}`,
    symbols: [SPEED, RADIUS, GRAVITY, ...PLACES],
  },
});
