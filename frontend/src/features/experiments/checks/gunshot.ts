import { exhibitChecks } from "../check-types";
import cases from "./gunshot.json";

const c = { tex: "c", key: "gunshot_c", unit: "m/s" };
const v = { tex: "v", key: "gunshot_v", unit: "m/s" };
const L = { tex: "L", key: "gunshot_L", unit: "m" };
const b = { tex: "b", key: "gunshot_b", unit: "m" };
const v0 = { tex: "v_0", key: "gunshot_v0", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  cone: {
    tex: String.raw`\mu = \arcsin\frac{c}{v}`,
    symbols: [{ tex: String.raw`\mu`, key: "gunshot_mu", unit: "°" }, c, v],
  },
  recorded: {
    tex: String.raw`\begin{aligned} \Delta t &= \frac{\sqrt{L^2 + b^2}}{c} - \frac{L}{v} \\ &\quad - \frac{b}{c}\sqrt{1 - \frac{c^2}{v^2}} \end{aligned}`,
    symbols: [{ tex: String.raw`\Delta t`, key: "gunshot_dt", unit: "s" }, L, b, c, v],
  },
  sent: {
    tex: String.raw`x_K = L - \frac{b}{\sqrt{v^2/c^2 - 1}}`,
    symbols: [{ tex: "x_K", key: "gunshot_xK", unit: "m" }, L, b, v, c],
  },
  estimate: {
    tex: String.raw`L = \frac{\Delta t}{\dfrac{1}{c} - \dfrac{1}{v}}`,
    symbols: [L, { tex: String.raw`\Delta t`, key: "gunshot_dt", unit: "s" }, c, v],
  },
  brake: {
    tex: String.raw`t = \frac{L}{\sqrt{v_0\,v_L}}`,
    symbols: [{ tex: "t", key: "gunshot_t", unit: "s" }, L, v0, { tex: "v_L", key: "gunshot_vL", unit: "m/s" }],
  },
  longest: {
    tex: String.raw`\begin{gathered} \Delta t = \frac{s}{c} - \frac{s}{\sqrt{v_0\,c}} \\ s = \frac{\sqrt{v_0} - \sqrt{c}}{\kappa} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "gunshot_dt", unit: "s" },
      { tex: "s", key: "gunshot_s", unit: "m" },
      c,
      v0,
      { tex: String.raw`\kappa`, key: "gunshot_kappa", unit: "√(m/s)/m" },
    ],
  },
});
