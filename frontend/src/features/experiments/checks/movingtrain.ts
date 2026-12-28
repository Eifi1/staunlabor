import { exhibitChecks } from "../check-types";
import cases from "./movingtrain.json";

const HEIGHT = { tex: "h", key: "movingtrain_h", unit: "m" };
const GRAVITY = { tex: "g", key: "movingtrain_g", unit: "m/s²" };
const SPEED = { tex: "v", key: "movingtrain_v", unit: "m/s" };
const FALL = { tex: "T", key: "movingtrain_T", unit: "s" };
const CHANGE = { tex: "a", key: "movingtrain_a", unit: "m/s²" };
const AHEAD = { tex: "d", key: "movingtrain_d", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  fall: {
    tex: String.raw`T = \sqrt{\frac{2\,h}{g}} = \sqrt{\frac{2 \cdot 1.5}{9.80665}}`,
    symbols: [FALL, HEIGHT, GRAVITY],
  },
  foot: {
    tex: String.raw`d = v\,T - v\,T = 0`,
    symbols: [AHEAD, SPEED, FALL],
  },
  way: {
    tex: String.raw`x = v\,T = \frac{100}{3.6}\,\sqrt{\frac{2 \cdot 1.5}{9.80665}}`,
    symbols: [{ tex: "x", key: "movingtrain_x", unit: "m" }, SPEED, FALL],
  },
  quarter: {
    tex: String.raw`y = h - \frac{g}{2}\left(\frac{T}{2}\right)^2 = \frac34\,h`,
    symbols: [{ tex: "y", key: "movingtrain_y", unit: "m" }, HEIGHT, GRAVITY, FALL],
  },
  brake: {
    tex: String.raw`d = \frac{a}{2}\,T^2 = \frac{a}{g}\,h`,
    symbols: [AHEAD, CHANGE, FALL, GRAVITY, HEIGHT],
  },
  stands: {
    tex: String.raw`d = v\,T - \frac{v^2}{2\,a}`,
    symbols: [AHEAD, SPEED, FALL, CHANGE],
  },
});
