import { exhibitChecks } from "../check-types";
import cases from "./ropeearth.json";

const h = { tex: "h", key: "ropeearth_h", unit: "m" };
const d = { tex: "d", key: "ropeearth_d", unit: "m" };
const R = { tex: "R", key: "ropeearth_R", unit: "m" };
const theta = { tex: String.raw`\theta`, key: "ropeearth_theta", unit: "rad" };

/** The rope pulled up at one point: the angle, then the height. */
const POINT = String.raw`\begin{gathered} 2R\,(\tan\theta - \theta) = d \\ h = R\left(\frac{1}{\cos\theta} - 1\right) \end{gathered}`;

export const CHECKS = exhibitChecks(cases, {
  cat: {
    tex: String.raw`h = \frac{d}{2\pi}`,
    symbols: [h, d],
  },
  metre: {
    tex: String.raw`d = 2\pi\,h`,
    symbols: [d, h],
  },
  belt: {
    tex: POINT,
    symbols: [h, d, R, theta],
  },
  football: {
    tex: String.raw`h = \frac{U + d}{2\pi} - \frac{U}{2\pi}`,
    symbols: [h, { tex: "U", key: "ropeearth_U", unit: "m" }, d],
  },
  millimetre: {
    tex: String.raw`\frac{h}{h_1} = \left(\frac{d}{d_1}\right)^{2/3}`,
    symbols: [h, d, { tex: "h_1", key: "ropeearth_h1", unit: "m" }, { tex: "d_1", key: "ropeearth_d1", unit: "m" }],
  },
  tent: {
    tex: POINT,
    symbols: [h, d, R, theta],
  },
});
