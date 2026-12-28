import { exhibitChecks } from "../check-types";
import cases from "./rocketequation.json";

const SPEED = { tex: "v", key: "rocketequation_v", unit: "km/s" };
const EXHAUST = { tex: "u", key: "rocketequation_u", unit: "km/s" };
const FULL = { tex: "m_0", key: "rocketequation_m0", unit: "t" };
const EMPTY = { tex: "m_1", key: "rocketequation_m1", unit: "t" };
const SHARE = { tex: String.raw`\varphi`, key: "rocketequation_phi" };
const FUEL = { tex: String.raw`\varphi = 1 - e^{-v/u}`, symbols: [SHARE, SPEED, EXHAUST] };

export const CHECKS = exhibitChecks(cases, {
  orbit: FUEL,
  stage: FUEL,
  hydrogen: FUEL,
  away: { tex: String.raw`\frac{m_0}{m_1} = e^{v/u}`, symbols: [FULL, EMPTY, SPEED, EXHAUST] },
  half: {
    tex: String.raw`v_\text{h} = -u\,\ln\!\left(1 - \frac{\varphi}{2}\right)`,
    symbols: [{ tex: String.raw`v_\text{h}`, key: "rocketequation_vh", unit: "km/s" }, EXHAUST, SHARE],
  },
  widest: {
    tex: String.raw`\frac{R}{R_\text{E}} = \frac{u}{v_\text{E}}\,\ln\frac{m_0}{m_1}`,
    symbols: [
      { tex: "R", key: "rocketequation_R", unit: "km" },
      { tex: String.raw`R_\text{E}`, key: "rocketequation_RE", unit: "km" },
      EXHAUST,
      { tex: String.raw`v_\text{E}`, key: "rocketequation_vE", unit: "km/s" },
      FULL,
      EMPTY,
    ],
  },
});
