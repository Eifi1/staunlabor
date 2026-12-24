import { exhibitChecks } from "../check-types";
import cases from "./gps.json";

export const CHECKS = exhibitChecks(cases, {
  nanosecond: {
    tex: String.raw`s = c\,t`,
    symbols: [
      { tex: "s", key: "gps_s", unit: "m" },
      { tex: "c", key: "gps_c", unit: "m/s" },
      { tex: "t", key: "gps_t", unit: "s" },
    ],
  },
  orbit: {
    tex: String.raw`h = \sqrt[3]{\frac{GM\,T^2}{4\pi^2}} - R`,
    symbols: [
      { tex: "h", key: "gps_h", unit: "km" },
      { tex: "GM", key: "gps_GM", unit: "m³/s²" },
      { tex: "T", key: "gps_T", unit: "s" },
      { tex: "R", key: "gps_R", unit: "km" },
    ],
  },
  rate: {
    tex: String.raw`g = \frac{|\Phi_0|}{c^2} - \frac{3\,GM}{2\,a\,c^2}`,
    symbols: [
      { tex: "g", key: "gps_g" },
      { tex: String.raw`\Phi_0`, key: "gps_Phi", unit: "m²/s²" },
      { tex: "GM", key: "gps_GM", unit: "m³/s²" },
      { tex: "a", key: "gps_a", unit: "m" },
      { tex: "c", key: "gps_c", unit: "m/s" },
    ],
  },
  clock: {
    tex: String.raw`b = \frac{p_3 - a + y}{c}\,,\quad y = \frac{K^2 - a^2}{2\,(K - a\cos\theta)}\,,\quad K = p_1 - p_3 + a`,
    symbols: [
      { tex: "b", key: "gps_b", unit: "s" },
      { tex: "p_1", key: "gps_p1", unit: "km" },
      { tex: "p_3", key: "gps_p3", unit: "km" },
      { tex: "a", key: "gps_a", unit: "km" },
      { tex: "y", key: "gps_y", unit: "km" },
      { tex: String.raw`\theta`, key: "gps_theta", unit: "°" },
      { tex: "K", key: "gps_K", unit: "km" },
      { tex: "c", key: "gps_c", unit: "km/s" },
    ],
  },
  plane: {
    tex: String.raw`D = \sqrt{\frac{1}{2\cos^2 e} + \frac{3/2}{(1 - \sin e)^2}}`,
    symbols: [
      { tex: "D", key: "gps_D" },
      { tex: "e", key: "gps_e", unit: "°" },
    ],
  },
  space: {
    tex: String.raw`D = \sqrt{\frac{4/3}{\cos^2 e} + \frac{4/3}{(1 - \sin e)^2}}`,
    symbols: [
      { tex: "D", key: "gps_D" },
      { tex: "e", key: "gps_e", unit: "°" },
    ],
  },
});
