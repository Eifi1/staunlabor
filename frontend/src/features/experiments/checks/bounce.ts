import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./bounce.json";
import { G, MASS, TIME } from "./symbols";

const V_INF: CheckSymbol = { tex: String.raw`v_\infty`, key: "v_inf", unit: "m/s" };
const E_REST: CheckSymbol = { tex: "e", key: "e_rest" };
const U_UP: CheckSymbol = { tex: "u", key: "u_up", unit: "m/s" };
const Y_PEAK: CheckSymbol = { tex: String.raw`y_{\mathrm{peak}}`, key: "y_peak", unit: "m" };
const H_DROP_BOUNCE: CheckSymbol = { tex: "h", key: "h_drop", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  landing: {
    tex: String.raw`t = \frac{v_\infty}{g}\,\operatorname{arcosh}\!\left(e^{g h / v_\infty^2}\right), \qquad v_\infty = \sqrt{\frac{2 m g}{\rho\, C_D A}}`,
    symbols: [
      TIME,
      V_INF,
      G,
      H_DROP_BOUNCE,
      MASS,
      { tex: String.raw`\rho`, key: "rho_air", unit: "kg/m³" },
      { tex: "C_D", key: "c_drag" },
      { tex: "A", key: "A_cross", unit: "m²" },
    ],
  },
  apex: {
    tex: String.raw`y_{\mathrm{peak}} = \frac{v_\infty^2}{2g}\,\ln\!\left(1 + \frac{u^2}{v_\infty^2}\right), \qquad u = e\,v_\infty \tanh\frac{g\,t_1}{v_\infty}`,
    symbols: [Y_PEAK, V_INF, G, U_UP, E_REST, { tex: "t_1", key: "t_land", unit: "s" }],
  },
  flight: {
    tex: String.raw`T = t_f \arctan\frac{u}{v_\infty} + t_f \operatorname{arcosh}\!\left(e^{g\,y_{\mathrm{peak}}/v_\infty^2}\right), \qquad t_f = \frac{v_\infty}{g}`,
    symbols: [{ tex: "T", key: "T_flight", unit: "s" }, { tex: "t_f", key: "t_f", unit: "s" }, U_UP, V_INF, Y_PEAK, G],
  },
  still: {
    tex: String.raw`T_{\mathrm{still}} = \sqrt{\frac{2h}{g}} \cdot \frac{1 + e}{1 - e}`,
    symbols: [{ tex: String.raw`T_{\mathrm{still}}`, key: "T_still", unit: "s" }, H_DROP_BOUNCE, G, E_REST],
  },
});
