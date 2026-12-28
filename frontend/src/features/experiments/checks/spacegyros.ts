import { exhibitChecks } from "../check-types";
import cases from "./spacegyros.json";

const HELD = { tex: "H", key: "spacegyros_H", unit: "N·m·s" };
const ONE = { tex: "h", key: "spacegyros_h", unit: "N·m·s" };
const TORQUE = { tex: "M", key: "spacegyros_M", unit: "N·m" };
const ORBIT = { tex: "n", key: "spacegyros_n", unit: "rad/s" };
const ANGLE = { tex: String.raw`\theta`, key: "spacegyros_theta" };

export const CHECKS = exhibitChecks(cases, {
  capacity: {
    tex: String.raw`H = 4\,h`,
    symbols: [HELD, ONE],
  },
  torque: {
    tex: String.raw`T = h\,\dot\delta`,
    symbols: [
      { tex: "T", key: "spacegyros_T", unit: "N·m" },
      ONE,
      { tex: String.raw`\dot\delta`, key: "spacegyros_ddelta", unit: "rad/s" },
    ],
  },
  balance: {
    tex: String.raw`\tan 2\varepsilon = \frac{2\,I_{xz}}{I_z - I_x}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "spacegyros_eps", unit: "°" },
      { tex: "I_{xz}", key: "spacegyros_Ixz", unit: "kg·m²" },
      { tex: "I_z", key: "spacegyros_Iz", unit: "kg·m²" },
      { tex: "I_x", key: "spacegyros_Ix", unit: "kg·m²" },
    ],
  },
  hold: {
    tex: String.raw`M = \tfrac{3}{2}\,n^2\,\Delta J\,\sin 2\theta`,
    symbols: [TORQUE, ORBIT, { tex: String.raw`\Delta J`, key: "spacegyros_dJ", unit: "kg·m²" }, ANGLE],
  },
  still: {
    tex: String.raw`H = \frac{2\,J\,\Theta}{T}`,
    symbols: [
      HELD,
      { tex: "J", key: "spacegyros_J", unit: "kg·m²" },
      { tex: String.raw`\Theta`, key: "spacegyros_Theta", unit: "rad" },
      { tex: "T", key: "spacegyros_time", unit: "s" },
    ],
  },
  back: {
    tex: String.raw`H = \int_0^T M\,dt = 0`,
    symbols: [
      HELD,
      TORQUE,
      { tex: "T", key: "spacegyros_time", unit: "s" },
      { tex: "t", key: "spacegyros_t", unit: "s" },
    ],
  },
});
