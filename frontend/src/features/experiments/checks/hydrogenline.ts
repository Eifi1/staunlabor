import { exhibitChecks } from "../check-types";
import cases from "./hydrogenline.json";

const RING = { tex: "R", key: "hydrogenline_ring" };
const SUN = { tex: "R_0", key: "hydrogenline_sun" };
const DIRECTION = { tex: "l", key: "hydrogenline_direction" };
const SPEED = { tex: "v", key: "hydrogenline_speed" };
const ROTATION = { tex: String.raw`\Theta`, key: "hydrogenline_rotation" };
const DISTANCE = { tex: "d", key: "hydrogenline_distance" };
const ANGLE = { tex: String.raw`\beta`, key: "hydrogenline_angle" };

const PLACE = [DISTANCE, SUN, DIRECTION, RING, ROTATION, SPEED];

export const CHECKS = exhibitChecks(cases, {
  wave: {
    tex: String.raw`\lambda = \frac{c}{f_0}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "hydrogenline_length" },
      { tex: "c", key: "hydrogenline_light" },
      { tex: "f_0", key: "hydrogenline_rest" },
    ],
  },
  edge: {
    tex: String.raw`\begin{aligned} \ln\frac{R}{R_b} &= -(\beta - \beta_b)\tan\psi \\ \tan l &= \frac{R \sin\beta}{R_0 - R\cos\beta} \end{aligned}`,
    symbols: [
      RING,
      { tex: "R_b", key: "hydrogenline_bend_ring" },
      ANGLE,
      { tex: String.raw`\beta_b`, key: "hydrogenline_bend_angle" },
      { tex: String.raw`\psi`, key: "hydrogenline_slope" },
      DIRECTION,
      SUN,
    ],
  },
  far: {
    tex: String.raw`\begin{aligned} R &= \frac{R_0\,\Theta \sin l}{v + \Theta \sin l} \\ d &= R_0 \cos l \\ &\quad + \sqrt{R^2 - R_0^2 \sin^2 l} \end{aligned}`,
    symbols: PLACE,
  },
  pair: {
    tex: String.raw`\begin{aligned} R &= R_0\,\frac{118}{42 + 118} \\ d &= \frac{\sqrt{3}}{2} R_0 + \sqrt{R^2 - \frac{R_0^2}{4}} \end{aligned}`,
    symbols: [RING, SUN, DISTANCE],
  },
  dust: {
    tex: String.raw`L = 100^{-1.8\,d/5}`,
    symbols: [{ tex: "L", key: "hydrogenline_left" }, DISTANCE],
  },
  atoms: {
    tex: String.raw`n = \frac{1}{\frac{3}{4} A}`,
    symbols: [
      { tex: "n", key: "hydrogenline_atoms" },
      { tex: "A", key: "hydrogenline_rate" },
    ],
  },
});
