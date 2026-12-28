import { exhibitChecks } from "../check-types";
import cases from "./delayedrover.json";

const c = { tex: "c", key: "delayedrover_c", unit: "km/s" };
const d = { tex: "d", key: "delayedrover_d", unit: "km" };
const tau = { tex: String.raw`\tau`, key: "delayedrover_tau", unit: "s" };
const v = { tex: "v", key: "delayedrover_v", unit: "m/s" };
const R = { tex: "R", key: "delayedrover_R", unit: "m" };

/** Mars's distance: the difference of the two planets' places. */
const DISTANCE = {
  tex: String.raw`d = \left|\,\vec r_M - \vec r_E\,\right|`,
  symbols: [
    d,
    { tex: String.raw`\vec r_M`, key: "delayedrover_rM", unit: "km" },
    { tex: String.raw`\vec r_E`, key: "delayedrover_rE", unit: "km" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  near2027: DISTANCE,
  near2035: DISTANCE,
  moon: { tex: String.raw`\tau = \frac{d}{c}`, symbols: [tau, d, c] },
  blind: {
    tex: String.raw`s = v \cdot 2\tau`,
    symbols: [{ tex: "s", key: "delayedrover_s", unit: "m" }, v, tau],
  },
  limit: {
    tex: String.raw`v_{\max} = \frac{R}{2\tau}`,
    symbols: [{ tex: String.raw`v_{\max}`, key: "delayedrover_vmax", unit: "m/s" }, R, tau],
  },
  stopgo: {
    tex: String.raw`\bar v = \frac{R}{\dfrac{R}{v} + 2\tau}`,
    symbols: [{ tex: String.raw`\bar v`, key: "delayedrover_vbar", unit: "m/s" }, R, v, tau],
  },
});
