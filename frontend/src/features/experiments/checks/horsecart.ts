import { exhibitChecks } from "../check-types";
import cases from "./horsecart.json";

const PUSH = { tex: "F", key: "horsecart_F", unit: "N" };
const HORSE = { tex: "m", key: "horsecart_m", unit: "kg" };
const CART = { tex: "M", key: "horsecart_M", unit: "kg" };
const WHEELS = { tex: "R", key: "horsecart_R", unit: "N" };
const ACCEL = { tex: "a", key: "horsecart_a", unit: "m/s²" };
const TRACE = { tex: "T", key: "horsecart_T", unit: "N" };
const GRAVITY = { tex: "g", key: "horsecart_g", unit: "m/s²" };

export const CHECKS = exhibitChecks(cases, {
  professor: { tex: String.raw`a = \frac{F - R}{m + M}`, symbols: [ACCEL, PUSH, WHEELS, HORSE, CART] },
  hands: { tex: String.raw`T = M\,a + R`, symbols: [TRACE, CART, ACCEL, WHEELS] },
  tow: {
    tex: String.raw`T = c\,M\,g`,
    symbols: [TRACE, { tex: "c", key: "horsecart_c" }, CART, GRAVITY],
  },
  slip: {
    tex: String.raw`F_\mathrm{max} = \mu_\mathrm{s}\,m\,g`,
    symbols: [
      { tex: String.raw`F_\mathrm{max}`, key: "horsecart_Fmax", unit: "N" },
      { tex: String.raw`\mu_\mathrm{s}`, key: "horsecart_mus" },
      HORSE,
      GRAVITY,
    ],
  },
  walk: {
    tex: String.raw`t = \frac{(m + M)\,v}{F - R}`,
    symbols: [
      { tex: "t", key: "horsecart_t", unit: "s" },
      HORSE,
      CART,
      { tex: "v", key: "horsecart_v", unit: "m/s" },
      PUSH,
      WHEELS,
    ],
  },
});
