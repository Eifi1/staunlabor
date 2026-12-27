import { exhibitChecks } from "../check-types";
import cases from "./glory.json";

const R = { tex: "r", key: "glory_r", unit: "µm" };
const RING = { tex: String.raw`\theta`, key: "glory_theta", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  first: { tex: String.raw`\theta \approx \frac{24}{r}`, symbols: [RING, R] },
  second: { tex: String.raw`\theta \approx \frac{37}{r}`, symbols: [RING, R] },
  photo: {
    tex: String.raw`\theta = \frac{d}{2}`,
    symbols: [RING, { tex: "d", key: "glory_across", unit: "°" }],
  },
  corona: { tex: String.raw`\theta \approx \frac{16}{r}`, symbols: [RING, R] },
  washed: {
    tex: String.raw`\rho = \frac{R}{R + G + B}`,
    symbols: [
      { tex: String.raw`\rho`, key: "glory_share" },
      { tex: "R,\\ G,\\ B", key: "glory_rgb" },
    ],
  },
  shadow: {
    tex: String.raw`\cos\alpha = \frac{D^2 - ab}{\sqrt{D^2 + a^2}\,\sqrt{D^2 + b^2}}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "glory_alpha", unit: "°" },
      { tex: "D", key: "glory_cloud", unit: "m" },
      { tex: "a,\\ b", key: "glory_parts", unit: "m" },
    ],
  },
});
