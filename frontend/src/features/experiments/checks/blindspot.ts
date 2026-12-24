import { exhibitChecks } from "../check-types";
import cases from "./blindspot.json";

export const CHECKS = exhibitChecks(cases, {
  position: {
    tex: String.raw`\theta = \arctan\frac{s}{d_0} = \theta_0 = 15.5^\circ`,
    symbols: [
      { tex: String.raw`\theta`, key: "blindspot_theta", unit: "°" },
      { tex: "s", key: "blindspot_s", unit: "mm" },
      { tex: "d_0", key: "blindspot_d0", unit: "mm" },
      { tex: String.raw`\theta_0`, key: "blindspot_theta0", unit: "°" },
    ],
  },
  distance: {
    tex: String.raw`d_0 = s\,\frac{\cos\theta_0}{\sin\theta_0}, \qquad \theta_0 = 15.5^\circ, \ s = 80\ \text{mm}`,
    symbols: [
      { tex: "d_0", key: "blindspot_d0", unit: "mm" },
      { tex: "s", key: "blindspot_s", unit: "mm" },
      { tex: String.raw`\theta_0`, key: "blindspot_theta0", unit: "°" },
    ],
  },
  width: {
    tex: String.raw`2c = 2a\sqrt{1 - \left(\frac{\varphi_0}{b}\right)^2}, \qquad a = 2.75^\circ, \ b = 3.75^\circ, \ \varphi_0 = 1.5^\circ`,
    symbols: [
      { tex: "c", key: "blindspot_c", unit: "°" },
      { tex: "a", key: "blindspot_a", unit: "°" },
      { tex: "b", key: "blindspot_b", unit: "°" },
      { tex: String.raw`\varphi_0`, key: "blindspot_phi0", unit: "°" },
    ],
  },
  near: {
    tex: String.raw`d_\text{near} = \frac{s + r}{\tan(\theta_0 + c)}`,
    symbols: [
      { tex: String.raw`d_\text{near}`, key: "blindspot_near", unit: "mm" },
      { tex: "s", key: "blindspot_s", unit: "mm" },
      { tex: "r", key: "blindspot_r", unit: "mm" },
      { tex: String.raw`\theta_0`, key: "blindspot_theta0", unit: "°" },
      { tex: "c", key: "blindspot_c", unit: "°" },
    ],
  },
  far: {
    tex: String.raw`d_\text{far} = \frac{s - r}{\tan(\theta_0 - c)}`,
    symbols: [
      { tex: String.raw`d_\text{far}`, key: "blindspot_far", unit: "mm" },
      { tex: "s", key: "blindspot_s", unit: "mm" },
      { tex: "r", key: "blindspot_r", unit: "mm" },
      { tex: String.raw`\theta_0`, key: "blindspot_theta0", unit: "°" },
      { tex: "c", key: "blindspot_c", unit: "°" },
    ],
  },
  card: {
    tex: String.raw`w = 85.60\ \text{mm} \cdot \frac{96\ \text{px}}{25.4\ \text{mm}}, \qquad h = 53.98\ \text{mm} \cdot \frac{96\ \text{px}}{25.4\ \text{mm}}`,
    symbols: [
      { tex: "w", key: "blindspot_w", unit: "px" },
      { tex: "h", key: "blindspot_h", unit: "px" },
    ],
  },
});
