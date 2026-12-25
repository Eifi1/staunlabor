import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./gravitypendulum.json";

const LOSS: CheckSymbol = { tex: "v", key: "gravitypendulum_loss", unit: "s" };
const G: CheckSymbol = { tex: "g", key: "gravitypendulum_g", unit: "m/s²" };
const G0: CheckSymbol = { tex: "g_0", key: "gravitypendulum_g0", unit: "m/s²" };
const POLE: CheckSymbol = { tex: String.raw`\gamma_p`, key: "gravitypendulum_gp", unit: "m/s²" };
const EQUATOR: CheckSymbol = { tex: String.raw`\gamma_e`, key: "gravitypendulum_ge", unit: "m/s²" };

export const CHECKS = exhibitChecks(cases, {
  cayenne: {
    tex: String.raw`d = \frac{g_0 - g}{\pi^2}\,\text{s}^2`,
    symbols: [{ tex: "d", key: "gravitypendulum_short", unit: "m" }, G0, G],
  },
  quito: {
    tex: String.raw`\Delta m = 1000\ \text{g} \left(1 - \frac{g}{g_0}\right)`,
    symbols: [{ tex: String.raw`\Delta m`, key: "gravitypendulum_dm", unit: "g" }, G, G0],
  },
  wank: {
    tex: String.raw`v = 86400\ \text{s} \left(1 - \sqrt{\frac{g}{g_0}}\right)`,
    symbols: [LOSS, G, G0],
  },
  pole: {
    tex: String.raw`\gamma_p = \gamma_e\, \frac{1 + 0.0019319}{\sqrt{1 - 0.0066944}}`,
    symbols: [POLE, EQUATOR],
  },
  warm: {
    tex: String.raw`\begin{aligned} v &= 86400\ \text{s} \\ &\quad \cdot \left(1 - \frac{1}{\sqrt{1 + \alpha\, \vartheta}}\right) \\ \alpha &= 1.152 \cdot 10^{-5}\ /\text{°C} \end{aligned}`,
    symbols: [
      LOSS,
      { tex: String.raw`\alpha`, key: "gravitypendulum_alpha", unit: "1/°C" },
      { tex: String.raw`\vartheta`, key: "gravitypendulum_theta", unit: "°C" },
    ],
  },
  gain: {
    tex: String.raw`\Delta t = 86400\ \text{s} \left(\sqrt{\frac{\gamma_p}{\gamma_e}} - 1\right)`,
    symbols: [{ tex: String.raw`\Delta t`, key: "gravitypendulum_dt", unit: "s" }, POLE, EQUATOR],
  },
});
