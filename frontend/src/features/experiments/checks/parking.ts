import { exhibitChecks } from "../check-types";
import cases from "./parking.json";

const R = { tex: "r", key: "parking_r", unit: "m" };
const BASE = { tex: String.raw`\ell`, key: "parking_l", unit: "m" };
const NOSE = { tex: "k", key: "parking_k", unit: "m" };
const PARKED = { tex: "b", key: "parking_b", unit: "m" };
const RHO = { tex: String.raw`\rho`, key: "parking_rho", unit: "m" };
const EXTRA = { tex: "e", key: "parking_e", unit: "m" };
const MIDDLE = { tex: "m", key: "parking_m", unit: "m" };
const WIDTH = { tex: "w", key: "parking_w", unit: "m" };

/** The extra length, as its three lines stand in the source's one. */
const FORMULA = String.raw`\rho &= \sqrt{r^2 - \ell^2} \\ R &= \sqrt{\rho^2 + (\ell + k)^2} \\ e &= \sqrt{R^2 - (\rho - b)^2} \\ &\quad - (\ell + k)`;
const CORNER = { tex: "R", key: "parking_R", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  typical: {
    tex: String.raw`\begin{aligned} ${FORMULA} \end{aligned}`,
    symbols: [EXTRA, RHO, CORNER, R, BASE, NOSE, PARKED],
  },
  compact: {
    tex: String.raw`\begin{aligned} G &= L + e \\ ${FORMULA} \end{aligned}`,
    symbols: [
      { tex: "G", key: "parking_G", unit: "m" },
      { tex: "L", key: "parking_L", unit: "m" },
      EXTRA,
      RHO,
      CORNER,
      R,
      BASE,
      NOSE,
      PARKED,
    ],
  },
  wall: {
    tex: String.raw`\begin{aligned} D &= 2R \\ R^2 &= r^2 - \ell^2 + (\ell + k)^2 \end{aligned}`,
    symbols: [{ tex: "D", key: "parking_D", unit: "m" }, CORNER, R, BASE, NOSE],
  },
  turn: {
    tex: String.raw`\begin{aligned} \cos\varphi &= 1 - \frac{b + c}{2m} \\ m &= \sqrt{r^2 - \ell^2} - \frac{w}{2} \end{aligned}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "parking_phi", unit: "°" },
      PARKED,
      { tex: "c", key: "parking_c", unit: "m" },
      MIDDLE,
      R,
      BASE,
      WIDTH,
    ],
  },
  rolled: {
    tex: String.raw`\begin{aligned} \Delta x &= -\cos\psi\,\Delta s \\ \Delta\psi &= \pm\frac{\Delta s}{m} \end{aligned}`,
    symbols: [
      { tex: "x", key: "parking_x", unit: "m" },
      { tex: String.raw`\psi`, key: "parking_psi", unit: "rad" },
      { tex: String.raw`\Delta s`, key: "parking_ds", unit: "m" },
      MIDDLE,
    ],
  },
});
