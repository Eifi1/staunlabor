import { exhibitChecks } from "../check-types";
import cases from "./meteorradiant.json";

const a = { tex: "a", key: "meteorradiant_a", unit: "°" };
const phi = { tex: String.raw`\varphi`, key: "meteorradiant_phi", unit: "°" };
const delta = { tex: String.raw`\delta`, key: "meteorradiant_delta", unit: "°" };
const h = { tex: "h", key: "meteorradiant_h", unit: "°" };

/** The radiant's height, from the latitude, its declination and how far the sky still has to turn. */
const HEIGHT = String.raw`\sin a ={}& \sin\varphi\,\sin\delta \\ &+ \cos\varphi\,\cos\delta\,\cos h`;

export const CHECKS = exhibitChecks(cases, {
  crossing: {
    tex: String.raw`\begin{aligned} ${HEIGHT} \end{aligned}`,
    symbols: [a, phi, delta, h],
  },
  midnight: {
    tex: String.raw`\begin{aligned} h ={}& \alpha_\odot + 180^\circ - \alpha \\ ${HEIGHT} \end{aligned}`,
    symbols: [
      h,
      { tex: String.raw`\alpha_\odot`, key: "meteorradiant_sun", unit: "°" },
      { tex: String.raw`\alpha`, key: "meteorradiant_alpha", unit: "°" },
      a,
      phi,
      delta,
    ],
  },
  thirty: {
    tex: String.raw`\frac{N}{\mathrm{ZHR}} = \sin a, \qquad a = 30^\circ`,
    symbols: [
      { tex: "N", key: "meteorradiant_N", unit: "1/h" },
      { tex: String.raw`\mathrm{ZHR}`, key: "meteorradiant_ZHR", unit: "1/h" },
      a,
    ],
  },
  brighter: {
    tex: String.raw`\frac{N_1}{N_2} = r^{\,6.5 - 5.5} = r`,
    symbols: [
      { tex: "N_1", key: "meteorradiant_N1", unit: "1/h" },
      { tex: "N_2", key: "meteorradiant_N2", unit: "1/h" },
      { tex: "r", key: "meteorradiant_r" },
    ],
  },
  flight: {
    tex: String.raw`t = \frac{H_1 - H_2}{v\,\sin a}`,
    symbols: [
      { tex: "t", key: "meteorradiant_tf", unit: "s" },
      { tex: "H_1", key: "meteorradiant_H1", unit: "km" },
      { tex: "H_2", key: "meteorradiant_H2", unit: "km" },
      { tex: "v", key: "meteorradiant_v", unit: "km/s" },
      a,
    ],
  },
  far_back: {
    tex: String.raw`\theta = \arctan\frac{b}{s}`,
    symbols: [
      { tex: String.raw`\theta`, key: "meteorradiant_theta", unit: "°" },
      { tex: "b", key: "meteorradiant_b", unit: "km" },
      { tex: "s", key: "meteorradiant_s", unit: "km" },
    ],
  },
});
