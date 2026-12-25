import { exhibitChecks } from "../check-types";
import cases from "./scale.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  three_times: {
    tex: String.raw`W = \mu\,g\,x + \mu\,v^2, \quad x = \tfrac12\,g\,t^2,\ v = g\,t \ \Rightarrow\ W = \tfrac32\,\mu\,g^2\,t^2 = 3\,w(t)`,
    symbols: [
      { tex: "W", key: "scale_W", unit: "N" },
      { tex: String.raw`\mu`, key: "scale_mu", unit: "kg/m" },
      G,
      { tex: "x", key: "scale_x", unit: "m" },
      { tex: "v", key: "scale_v", unit: "m/s" },
      { tex: "t", key: "scale_t", unit: "s" },
      { tex: "w", key: "scale_w", unit: "N" },
    ],
  },
  last_link: {
    tex: String.raw`T = \sqrt{2L/g}: \quad W(T) = 3\,M\,g, \ \text{then}\ M\,g`,
    symbols: [
      { tex: "T", key: "scale_T", unit: "s" },
      { tex: "L", key: "scale_L", unit: "m" },
      G,
      { tex: "W", key: "scale_W", unit: "N" },
      { tex: "M", key: "scale_M", unit: "kg" },
    ],
  },
  ball_time: {
    tex: String.raw`\frac{t_f}{T} = \frac12\sqrt{\frac{\pi}{1 + 2\alpha}}\;\frac{\Gamma\!\left(\frac{1+\alpha}{1+2\alpha}\right)}{\Gamma\!\left(\frac{3+4\alpha}{2+4\alpha}\right)}, \qquad \alpha = 1 - \gamma = 0.17`,
    symbols: [
      { tex: "t_f", key: "scale_tf", unit: "s" },
      { tex: "T", key: "scale_T", unit: "s" },
      { tex: String.raw`\alpha`, key: "scale_alpha" },
      { tex: String.raw`\gamma`, key: "scale_gamma" },
      { tex: String.raw`\Gamma(\cdot)`, key: "scale_gammafn" },
    ],
  },
  measured_early: {
    tex: String.raw`\Delta t = T - t_f \approx 38\ \mathrm{ms}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "scale_dt", unit: "s" },
      { tex: "T", key: "scale_T", unit: "s" },
      { tex: "t_f", key: "scale_tf", unit: "s" },
    ],
  },
  momentum: {
    tex: String.raw`W - M\,g = \frac{\mathrm{d}}{\mathrm{d}t}\bigl(\mu\,y\,\dot y\bigr) = \mu\,\bigl(\dot y^2 + y\,\ddot y\bigr), \qquad \ddot y = -g - (1 - \gamma)\,\frac{\dot y^2}{y + \ell}`,
    symbols: [
      { tex: "W", key: "scale_W", unit: "N" },
      { tex: "M", key: "scale_M", unit: "kg" },
      G,
      { tex: String.raw`\mu`, key: "scale_mu", unit: "kg/m" },
      { tex: "y", key: "scale_y", unit: "m" },
      { tex: String.raw`\dot y, \ddot y`, key: "scale_ydot", unit: "m/s, m/s²" },
      { tex: String.raw`\gamma`, key: "scale_gamma" },
      { tex: String.raw`\ell`, key: "scale_ell", unit: "m" },
    ],
  },
});
