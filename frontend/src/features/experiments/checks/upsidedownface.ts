import { exhibitChecks } from "../check-types";
import cases from "./upsidedownface.json";

const APART = { tex: "H", key: "upsidedownface_H", unit: "°" };
const OVERLAP = { tex: "h", key: "upsidedownface_h", unit: "°" };
const MIDDLE = { tex: String.raw`\varphi_0`, key: "upsidedownface_phi0", unit: "°" };
const SPEED = { tex: "v", key: "upsidedownface_v", unit: "°/s" };
const DELAY = { tex: String.raw`\tau`, key: "upsidedownface_tau", unit: "s" };
const TOLD = [
  { tex: "p", key: "upsidedownface_p" },
  { tex: "r", key: "upsidedownface_r" },
  { tex: "g", key: "upsidedownface_g" },
];

export const CHECKS = exhibitChecks(cases, {
  apart: {
    tex: String.raw`\begin{aligned} H &= h + 2\,v\,\tau \\ &= 15 + 0 \end{aligned}`,
    symbols: [APART, OVERLAP, SPEED, DELAY],
  },
  toward: {
    tex: String.raw`\begin{aligned} \varphi_1 &= \varphi_0 - \tfrac{1}{2} h \\ &= 97 - 7.5 \end{aligned}`,
    symbols: [{ tex: String.raw`\varphi_1`, key: "upsidedownface_phi1", unit: "°" }, MIDDLE, OVERLAP],
  },
  hand: {
    tex: String.raw`\begin{aligned} H &= h + 2\,v\,\tau \\ &= 15 + 2 \cdot 12 \cdot 0.4 \end{aligned}`,
    symbols: [APART, OVERLAP, SPEED, DELAY],
  },
  middle: {
    tex: String.raw`\frac{(\varphi_1 - v\tau) + (\varphi_2 + v\tau)}{2} = \varphi_0`,
    symbols: [{ tex: String.raw`\varphi_1,\ \varphi_2`, key: "upsidedownface_phi12", unit: "°" }, SPEED, DELAY, MIDDLE],
  },
  upright: {
    tex: String.raw`\begin{aligned} p &= 1 - \frac{1 - r}{g} \\ &= 1 - \frac{1 - 0.837}{0.946} \end{aligned}`,
    symbols: TOLD,
  },
  inverted: {
    tex: String.raw`\begin{aligned} p &= 1 - \frac{1 - r}{g} \\ &= 1 - \frac{1 - 0.148}{0.934} \end{aligned}`,
    symbols: TOLD,
  },
});
