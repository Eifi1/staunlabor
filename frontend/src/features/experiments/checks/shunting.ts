import { exhibitChecks } from "../check-types";
import cases from "./shunting.json";

const ROLLING = { tex: "m_1", key: "shunting_m1", unit: "t" };
const STANDING = { tex: "m_2", key: "shunting_m2", unit: "t" };
const TOUCH = { tex: "c", key: "shunting_c", unit: "m/s" };
const ENERGY = { tex: "E", key: "shunting_E", unit: "kJ" };
const GRAVITY = { tex: "g", key: "shunting_g", unit: "m/s²" };
const RESISTANCE = { tex: "w", key: "shunting_w" };

const TO_BUFFERS = String.raw`E = \frac12\,\frac{m_1\,m_2}{m_1 + m_2}\,c^2`;

export const CHECKS = exhibitChecks(cases, {
  together: {
    tex: String.raw`u = \frac{m_1\,c}{m_1 + m_2}`,
    symbols: [{ tex: "u", key: "shunting_u", unit: "m/s" }, ROLLING, STANDING, TOUCH],
  },
  buffers: {
    tex: TO_BUFFERS,
    symbols: [ENERGY, ROLLING, STANDING, TOUCH],
  },
  foot: {
    tex: String.raw`v = \sqrt{2\,g\,(h - w\,s)}`,
    symbols: [
      { tex: "v", key: "shunting_v", unit: "m/s" },
      GRAVITY,
      { tex: "h", key: "shunting_h", unit: "m" },
      RESISTANCE,
      { tex: "s", key: "shunting_s", unit: "m" },
    ],
  },
  release: {
    tex: String.raw`b = \sqrt{c^2 + 2\,g\,w\,d}`,
    symbols: [
      { tex: "b", key: "shunting_b", unit: "m/s" },
      TOUCH,
      GRAVITY,
      RESISTANCE,
      { tex: "d", key: "shunting_d", unit: "m" },
    ],
  },
  full: {
    tex: String.raw`c = \sqrt{2\,E\,\frac{m_1 + m_2}{m_1\,m_2}}`,
    symbols: [TOUCH, ENERGY, ROLLING, STANDING],
  },
  twelve: {
    tex: TO_BUFFERS,
    symbols: [ENERGY, ROLLING, STANDING, TOUCH],
  },
});
