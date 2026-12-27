import { exhibitChecks } from "../check-types";
import cases from "./turnedice.json";

const RATIO = { tex: String.raw`\varepsilon`, key: "turnedice_epsilon" };
const LIMIT = { tex: String.raw`\varepsilon_c`, key: "turnedice_epsilonc" };
const SHARE = { tex: String.raw`\alpha`, key: "turnedice_alpha" };
const TILT = { tex: String.raw`\theta`, key: "turnedice_theta", unit: "°" };
const HEIGHT = { tex: "H", key: "turnedice_H", unit: "mm" };
const CRITICAL = String.raw`\varepsilon_c = \sqrt{6\,\alpha\,(1 - \alpha)}`;

export const CHECKS = exhibitChecks(cases, {
  critical: { tex: CRITICAL, symbols: [LIMIT, SHARE] },
  arm: {
    tex: String.raw`\begin{aligned} \Delta x = \frac{H}{24\,\alpha}\,\Big( & \varepsilon^2 \sec\theta\,\tan\theta \\ + \big[12\,\alpha\,(\alpha & - 1) + \varepsilon^2\big] \sin\theta \Big) \end{aligned}`,
    symbols: [{ tex: String.raw`\Delta x`, key: "turnedice_dx", unit: "mm" }, HEIGHT, SHARE, RATIO, TILT],
  },
  beam: {
    tex: String.raw`\begin{gathered} ${CRITICAL} = 1 \\ \alpha = \tfrac12 \pm \tfrac{\sqrt3}{6} \end{gathered}`,
    symbols: [LIMIT, SHARE],
  },
  corner: { tex: String.raw`\theta = 45^\circ`, symbols: [TILT] },
  fall: {
    tex: String.raw`z_0 - z_{90} = \tfrac12\,H\,(1 - \varepsilon)\,(1 - \alpha)`,
    symbols: [{ tex: String.raw`z_0,\ z_{90}`, key: "turnedice_z", unit: "mm" }, HEIGHT, RATIO, SHARE],
  },
  leans: {
    tex: String.raw`\tan\theta = \sqrt{\frac{12\,\alpha\,(1 - \alpha)}{\varepsilon^2} - 2}`,
    symbols: [TILT, SHARE, RATIO],
  },
});
