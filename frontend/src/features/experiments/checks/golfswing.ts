import { exhibitChecks } from "../check-types";
import cases from "./golfswing.json";

const SPEED = { tex: "v", key: "golfswing_v", unit: "m/s" };
const ARM_LENGTH = { tex: "a_1", key: "golfswing_a1", unit: "m" };
const CLUB_LENGTH = { tex: "a_2", key: "golfswing_a2", unit: "m" };
const SHOULDER = { tex: "M_S", key: "golfswing_MS", unit: "N·m" };
const IMPACT = [
  { tex: String.raw`\dot\theta_1`, key: "golfswing_arm_rate", unit: "rad/s" },
  { tex: String.raw`\dot\theta_2`, key: "golfswing_wrist_rate", unit: "rad/s" },
  { tex: String.raw`\theta_1`, key: "golfswing_arm", unit: "rad" },
];
/** The head's speed towards the target where the shaft stands vertical. */
const HEAD = {
  tex: String.raw`\begin{aligned} v ={}& -a_1\sin\theta_1\,\dot\theta_1 \\ &+ a_2\,(\dot\theta_1 + \dot\theta_2) \end{aligned}`,
  symbols: [SPEED, ARM_LENGTH, CLUB_LENGTH, ...IMPACT],
};

export const CHECKS = exhibitChecks(cases, {
  speed: HEAD,
  arms: {
    tex: String.raw`E_1 = \tfrac{1}{2}\,I_1\,\dot\theta_1^{\,2}`,
    symbols: [
      { tex: "E_1", key: "golfswing_E1", unit: "J" },
      { tex: "I_1", key: "golfswing_I1", unit: "kg·m²" },
      IMPACT[0],
    ],
  },
  shoulders: {
    tex: String.raw`W = M_S\,\Delta\theta_1`,
    symbols: [
      { tex: "W", key: "golfswing_W", unit: "J" },
      SHOULDER,
      { tex: String.raw`\Delta\theta_1`, key: "golfswing_turned", unit: "rad" },
    ],
  },
  late: HEAD,
  standing: {
    tex: String.raw`m_2 = \frac{m_1}{2\,(1 + \cos\theta)}\,\frac{L_1}{L_2}`,
    symbols: [
      { tex: "m_2", key: "golfswing_m2", unit: "kg" },
      { tex: "m_1", key: "golfswing_m1", unit: "kg" },
      { tex: String.raw`\theta`, key: "golfswing_cock", unit: "rad" },
      { tex: "L_1", key: "golfswing_L1", unit: "m" },
      { tex: "L_2", key: "golfswing_L2", unit: "m" },
    ],
  },
  stiff: {
    tex: String.raw`\begin{gathered} v = (a_1 + a_2)\sqrt{\frac{2W}{I}} \\ W = \pi M_S + 2g'S \end{gathered}`,
    symbols: [
      SPEED,
      ARM_LENGTH,
      CLUB_LENGTH,
      { tex: "W", key: "golfswing_W_all", unit: "J" },
      { tex: "I", key: "golfswing_I", unit: "kg·m²" },
      SHOULDER,
      { tex: "g'", key: "golfswing_g", unit: "m/s²" },
      { tex: "S", key: "golfswing_S", unit: "kg·m" },
    ],
  },
});
