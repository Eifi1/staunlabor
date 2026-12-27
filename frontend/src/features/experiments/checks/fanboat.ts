import { exhibitChecks } from "../check-types";
import cases from "./fanboat.json";

const FAN = { tex: "F", key: "fanboat_F", unit: "N" };
const SAIL = { tex: "S", key: "fanboat_S", unit: "N" };
const CAUGHT = { tex: "c", key: "fanboat_c" };
const KEPT = { tex: "e", key: "fanboat_e" };
const TURN = { tex: String.raw`\theta`, key: "fanboat_theta", unit: "°" };
const FLOW = { tex: String.raw`\dot m`, key: "fanboat_mdot", unit: "kg/s" };

export const CHECKS = exhibitChecks(cases, {
  flat: { tex: String.raw`\frac{S}{F} = 1 - e\cos 90^\circ = 1`, symbols: [SAIL, FAN, KEPT] },
  half: { tex: String.raw`\frac{S - F}{F} = -\cos\theta`, symbols: [SAIL, FAN, TURN] },
  cup: { tex: String.raw`\frac{S - F}{F} = -e\cos\theta`, symbols: [SAIL, FAN, KEPT, TURN] },
  fan: {
    tex: String.raw`F = \dot m\,v = \rho\,\frac{\pi d^2}{4}\,v^2`,
    symbols: [
      FAN,
      FLOW,
      { tex: "v", key: "fanboat_v", unit: "m/s" },
      { tex: String.raw`\rho`, key: "fanboat_rho", unit: "kg/m³" },
      { tex: "d", key: "fanboat_d", unit: "m" },
    ],
  },
  enough: { tex: String.raw`c = \frac{1}{1 - e\cos\theta}`, symbols: [CAUGHT, KEPT, TURN] },
  metre: {
    tex: String.raw`\begin{gathered} x = u_\infty\big(t - \tau\,(1 - \mathrm{e}^{-t/\tau})\big) \\ u_\infty = \frac{S - F - R}{\dot m}, \quad \tau = \frac{M}{\dot m} \end{gathered}`,
    symbols: [
      { tex: "x", key: "fanboat_x", unit: "m" },
      { tex: "t", key: "fanboat_t", unit: "s" },
      { tex: String.raw`u_\infty`, key: "fanboat_uend", unit: "m/s" },
      { tex: String.raw`\tau`, key: "fanboat_tau", unit: "s" },
      SAIL,
      FAN,
      { tex: "R", key: "fanboat_R", unit: "N" },
      FLOW,
      { tex: "M", key: "fanboat_M", unit: "kg" },
    ],
  },
});
