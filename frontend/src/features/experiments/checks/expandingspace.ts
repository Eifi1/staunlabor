import { exhibitChecks } from "../check-types";
import cases from "./expandingspace.json";

const MATTER = { tex: String.raw`\Omega_m`, key: "expandingspace_matter" };
const DARK = { tex: String.raw`\Omega_\Lambda`, key: "expandingspace_dark" };
const REDSHIFT = { tex: "z", key: "expandingspace_z" };
const SLOWING = { tex: "q_0", key: "expandingspace_slowing" };
const LIGHT = { tex: "L", key: "expandingspace_light" };
const TIME = { tex: "t", key: "expandingspace_time" };
const HUBBLE_TIME = { tex: "1/H_0", key: "expandingspace_hubble_time" };

export const CHECKS = exhibitChecks(cases, {
  flat: {
    tex: String.raw`\Omega_m = 0.295 \pm 0.034`,
    symbols: [MATTER],
  },
  slowing: {
    tex: String.raw`q_0 = \frac{\Omega_m}{2} - \Omega_\Lambda = -0.55`,
    symbols: [SLOWING, MATTER, DARK],
  },
  matter: {
    tex: String.raw`\begin{aligned} L &= \left(\frac{z + z^2/2}{d}\right)^{\!2} \\ d &= 2\left(1 + z - \sqrt{1+z}\right) \\ z &= 0.491 \end{aligned}`,
    symbols: [LIGHT, { tex: "d", key: "expandingspace_d" }, REDSHIFT],
  },
  open: {
    tex: String.raw`\begin{aligned} L &= \left(\frac{z + z^2/2}{d}\right)^{\!2} \\ d &= \frac{q_0 z + (q_0 - 1)\,b}{q_0^2} \\ b &= \sqrt{1 + 2 q_0 z} - 1 \\ q_0 &= 0.15, \quad z = 0.491 \end{aligned}`,
    symbols: [LIGHT, { tex: "d", key: "expandingspace_d" }, SLOWING, REDSHIFT, { tex: "b", key: "expandingspace_b" }],
  },
  travel: {
    tex: String.raw`t = \frac{2}{3 H_0}\left[1 - (1+z)^{-3/2}\right]`,
    symbols: [TIME, HUBBLE_TIME, REDSHIFT],
  },
  turned: {
    tex: String.raw`\begin{aligned} t &= \frac{2\,(u_1 - u_2)}{3 H_0 \sqrt{\Omega_\Lambda}} \\ \sinh u_1 &= \sqrt{\Omega_\Lambda/\Omega_m} \\ \sinh u_2 &= \sqrt{1/2} \end{aligned}`,
    symbols: [
      TIME,
      { tex: "u_1", key: "expandingspace_u1" },
      { tex: "u_2", key: "expandingspace_u2" },
      HUBBLE_TIME,
      DARK,
      MATTER,
    ],
  },
});
