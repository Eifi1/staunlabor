import { exhibitChecks } from "../check-types";
import cases from "./gyrocar.json";

const H = { tex: "H", key: "gyrocar_H", unit: "N·m·s" };
const W = { tex: "W", key: "gyrocar_W", unit: "N·m" };
const A = { tex: "A", key: "gyrocar_A", unit: "kg·m²" };
const J = { tex: "J", key: "gyrocar_J", unit: "kg·m²" };
const PUSH = { tex: "k", key: "gyrocar_k", unit: "N·m/°" };
const CENTRE = { tex: "c", key: "gyrocar_c", unit: "N·m/°" };
const BRAKE = { tex: "b", key: "gyrocar_b", unit: "N·m·s" };

export const CHECKS = exhibitChecks(cases, {
  momentum: {
    tex: String.raw`H = \tfrac{1}{2}\,m\,r^2 \cdot 2\pi n`,
    symbols: [
      H,
      { tex: "m", key: "gyrocar_m", unit: "kg" },
      { tex: "r", key: "gyrocar_r", unit: "m" },
      { tex: "n", key: "gyrocar_n", unit: "1/s" },
    ],
  },
  first_second: {
    tex: String.raw`\begin{aligned} A\ddot\varphi + H\dot\alpha &= W\varphi \\ J\ddot\alpha - H\dot\varphi &= k\varphi + c\,\alpha - b\,\dot\alpha \end{aligned}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "gyrocar_phi", unit: "°" },
      { tex: String.raw`\alpha`, key: "gyrocar_alpha", unit: "°" },
      A,
      H,
      W,
      J,
      PUSH,
      CENTRE,
      BRAKE,
    ],
  },
  tip_under_load: {
    tex: String.raw`\frac{\alpha}{-\varphi} = \frac{k}{c}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "gyrocar_alpha", unit: "°" },
      { tex: String.raw`\varphi`, key: "gyrocar_phi", unit: "°" },
      PUSH,
      CENTRE,
    ],
  },
  least_push: {
    tex: String.raw`k > \frac{b\,W}{H}`,
    symbols: [PUSH, BRAKE, W, H],
  },
  least_speed: {
    tex: String.raw`H^2 > J\,W + A\,c`,
    symbols: [H, J, W, A, CENTRE],
  },
  turn: {
    tex: String.raw`\Omega\,H < c`,
    symbols: [{ tex: String.raw`\Omega`, key: "gyrocar_Omega", unit: "°/s" }, H, CENTRE],
  },
});
