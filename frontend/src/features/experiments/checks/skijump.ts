import { exhibitChecks } from "../check-types";
import cases from "./skijump.json";

const INTO = { tex: String.raw`v_\perp`, key: "skijump_vn", unit: "m/s" };
const SPEED = { tex: "v", key: "skijump_v", unit: "m/s" };
const PATH = { tex: String.raw`\varphi`, key: "skijump_phi", unit: "°" };
const GROUND = { tex: String.raw`\beta`, key: "skijump_beta", unit: "°" };
const HEIGHT = { tex: "h", key: "skijump_h", unit: "m" };
const GRAVITY = { tex: "g", key: "skijump_g", unit: "m/s²" };
const START = { tex: "v_0", key: "skijump_v0", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  at_k: {
    tex: String.raw`v_\perp = v\,\sin(\varphi - \beta)`,
    symbols: [INTO, SPEED, PATH, GROUND],
  },
  at_l: {
    tex: String.raw`h = \frac{v^2\,\sin^2(\varphi - \beta)}{2\,g}`,
    symbols: [HEIGHT, SPEED, PATH, GROUND, GRAVITY],
  },
  landing_speed: {
    tex: String.raw`v = 0.68\,v_0 + 12.44`,
    symbols: [SPEED, START],
  },
  study: {
    tex: String.raw`h = \frac{v_\perp^2}{2\,g}`,
    symbols: [HEIGHT, INTO, GRAVITY],
  },
  bare: {
    tex: String.raw`v = \sqrt{v_0^2 + v_s^2 + 2\,g\,d}`,
    symbols: [
      SPEED,
      START,
      { tex: "v_s", key: "skijump_vs", unit: "m/s" },
      GRAVITY,
      { tex: "d", key: "skijump_d", unit: "m" },
    ],
  },
  steps: {
    tex: String.raw`\begin{aligned} \dot v &= g\,\sin\varphi - k_W\,v^2 \\ \dot\varphi &= \frac{g\,\cos\varphi - k_A\,v^2}{v} \end{aligned}`,
    symbols: [
      { tex: String.raw`\dot v`, key: "skijump_vdot", unit: "m/s²" },
      GRAVITY,
      PATH,
      { tex: "k_W", key: "skijump_kW", unit: "1/m" },
      SPEED,
      { tex: String.raw`\dot\varphi`, key: "skijump_phidot", unit: "rad/s" },
      { tex: "k_A", key: "skijump_kA", unit: "1/m" },
    ],
  },
});
