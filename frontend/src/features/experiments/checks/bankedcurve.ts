import { exhibitChecks } from "../check-types";
import cases from "./bankedcurve.json";

const TILT = { tex: String.raw`\theta`, key: "bankedcurve_theta", unit: "°" };
const LOAD = { tex: String.raw`\alpha`, key: "bankedcurve_alpha", unit: "°" };
const SPEED = { tex: "v", key: "bankedcurve_v", unit: "m/s" };
const RADIUS = { tex: "r", key: "bankedcurve_r", unit: "m" };
const GRAVITY = { tex: "g", key: "bankedcurve_g", unit: "m/s²" };
const GRIP = { tex: String.raw`\mu`, key: "bankedcurve_mu" };
const CANT = { tex: "h", key: "bankedcurve_h", unit: "mm" };
const WIDE = { tex: "w", key: "bankedcurve_w", unit: "mm" };

export const CHECKS = exhibitChecks(cases, {
  highway: {
    tex: String.raw`\tan\theta = \frac{v^2}{r\,g}`,
    symbols: [TILT, SPEED, RADIUS, GRAVITY],
  },
  timid: {
    tex: String.raw`\begin{gathered} \mu = \tan(\theta - \alpha) \\ \tan\alpha = \frac{v^2}{r\,g} \end{gathered}`,
    symbols: [GRIP, TILT, LOAD, SPEED, RADIUS, GRAVITY],
  },
  train: {
    tex: String.raw`\begin{gathered} v = \sqrt{r\,g\tan\theta} \\ \sin\theta = \frac{h}{w} \end{gathered}`,
    symbols: [SPEED, RADIUS, GRAVITY, TILT, CANT, WIDE],
  },
  deficiency: {
    tex: String.raw`\begin{gathered} \Delta h = w\sin\alpha - h \\ \tan\alpha = \frac{v^2}{r\,g} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta h`, key: "bankedcurve_dh", unit: "mm" },
      WIDE,
      LOAD,
      CANT,
      SPEED,
      RADIUS,
      GRAVITY,
    ],
  },
  fastest: {
    tex: String.raw`\begin{gathered} n\,(\cos\theta - \mu\sin\theta) = g \\ n\,(\sin\theta + \mu\cos\theta) = \frac{v^2}{r} \end{gathered}`,
    symbols: [{ tex: "n", key: "bankedcurve_n", unit: "m/s²" }, TILT, GRIP, GRAVITY, SPEED, RADIUS],
  },
  slip: {
    tex: String.raw`\begin{gathered} q = \frac{v^2}{r} \\ a = q\cos\theta - g\sin\theta \\ {} - \mu\,(g\cos\theta + q\sin\theta) \\ s = \tfrac{1}{2}\,a\,t^2 \end{gathered}`,
    symbols: [
      { tex: "q", key: "bankedcurve_q", unit: "m/s²" },
      SPEED,
      RADIUS,
      { tex: "a", key: "bankedcurve_a", unit: "m/s²" },
      TILT,
      GRAVITY,
      GRIP,
      { tex: "s", key: "bankedcurve_s", unit: "m" },
      { tex: "t", key: "bankedcurve_t", unit: "s" },
    ],
  },
});
