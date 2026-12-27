import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./overshootdot.json";

const ANGLE: CheckSymbol = { tex: String.raw`\varphi`, key: "overshootdot_phi", unit: "°" };
const SEAT: CheckSymbol = { tex: "n", key: "overshootdot_n" };
const SHARE: CheckSymbol = { tex: "u", key: "overshootdot_u", unit: "%/s" };
const SPEED: CheckSymbol = { tex: "v", key: "overshootdot_v", unit: "°/s" };
const SHIFT: CheckSymbol = { tex: "d", key: "overshootdot_d", unit: "°" };
const TIME: CheckSymbol = { tex: "T", key: "overshootdot_T", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  screen: {
    tex: String.raw`\varphi = 2 \arctan \frac{1}{2n}`,
    symbols: [ANGLE, SEAT],
  },
  speed: {
    tex: String.raw`v = \varphi \, \frac{u}{100\ \%}`,
    symbols: [SPEED, ANGLE, SHARE],
  },
  seen: {
    tex: String.raw`t = \frac{w}{u}`,
    symbols: [{ tex: "t", key: "overshootdot_t", unit: "s" }, { tex: "w", key: "overshootdot_w", unit: "%" }, SHARE],
  },
  slow: { tex: String.raw`T = \frac{d}{v}`, symbols: [TIME, SHIFT, SPEED] },
  fast: { tex: String.raw`T = \frac{d}{v}`, symbols: [TIME, SHIFT, SPEED] },
});
