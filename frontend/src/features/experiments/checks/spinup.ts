import { exhibitChecks } from "../check-types";
import cases from "./spinup.json";

const FIRST = { tex: "I_1", key: "spinup_I1", unit: "kg·m²" };
const SECOND = { tex: "I_2", key: "spinup_I2", unit: "kg·m²" };
const FIRST_SPEED = { tex: String.raw`\omega_1`, key: "spinup_w1", unit: "rad/s" };
const SECOND_SPEED = { tex: String.raw`\omega_2`, key: "spinup_w2", unit: "rad/s" };
const TORQUE = { tex: "T", key: "spinup_T", unit: "N·m" };
const HEAT = { tex: "Q", key: "spinup_Q", unit: "J" };

export const CHECKS = exhibitChecks(cases, {
  common: {
    tex: String.raw`n = \frac{I_1\,n_1}{I_1 + 3\,I_1}`,
    symbols: [{ tex: "n", key: "spinup_n", unit: "1/min" }, { tex: "n_1", key: "spinup_n1", unit: "1/min" }, FIRST],
  },
  lost: {
    tex: String.raw`\frac{Q}{E} = 1 - \frac{I_1}{I_1 + 3\,I_1}`,
    symbols: [HEAT, { tex: "E", key: "spinup_E", unit: "J" }, FIRST],
  },
  time: {
    tex: String.raw`t = \frac{I_1 I_2\,(\omega_1 - \omega_2)}{T\,(I_1 + I_2)}`,
    symbols: [{ tex: "t", key: "spinup_t", unit: "s" }, FIRST, SECOND, FIRST_SPEED, SECOND_SPEED, TORQUE],
  },
  heat: {
    tex: String.raw`Q = \frac{I_1 I_2\,(\omega_1 - \omega_2)^2}{2\,(I_1 + I_2)}`,
    symbols: [HEAT, FIRST, SECOND, FIRST_SPEED, SECOND_SPEED],
  },
  torque: {
    tex: String.raw`T = \tfrac{2}{3}\,\mu\,F\,R`,
    symbols: [
      TORQUE,
      { tex: String.raw`\mu`, key: "spinup_mu" },
      { tex: "F", key: "spinup_F", unit: "N" },
      { tex: "R", key: "spinup_R", unit: "m" },
    ],
  },
  against: {
    tex: String.raw`Q = \frac{1}{2}\,\frac{I_1 I_2}{I_1 + I_2}\,(\omega_1 - \omega_2)^2`,
    symbols: [HEAT, FIRST, SECOND, FIRST_SPEED, SECOND_SPEED],
  },
});
