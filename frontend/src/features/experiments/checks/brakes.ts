import { exhibitChecks } from "../check-types";
import cases from "./brakes.json";

export const CHECKS = exhibitChecks(cases, {
  fifty: {
    tex: String.raw`s = v\,t + \frac{v^2}{2\,\mu\,g}`,
    symbols: [
      { tex: "s", key: "brakes_s", unit: "m" },
      { tex: "v", key: "brakes_v", unit: "m/s" },
      { tex: "t", key: "brakes_t", unit: "s" },
      { tex: String.raw`\mu`, key: "brakes_mu" },
      { tex: "g", key: "brakes_g", unit: "m/s²" },
    ],
  },
  sixty: {
    tex: String.raw`s_b = \frac{v^2}{2\,\mu\,g}`,
    symbols: [
      { tex: "s_b", key: "brakes_sb", unit: "m" },
      { tex: "v", key: "brakes_v", unit: "m/s" },
      { tex: String.raw`\mu`, key: "brakes_mu" },
      { tex: "g", key: "brakes_g", unit: "m/s²" },
    ],
  },
  hundred: {
    tex: String.raw`s_b = \frac{v^2}{2\,\mu\,g} = 4 \cdot \frac{(v/2)^2}{2\,\mu\,g}`,
    symbols: [
      { tex: "s_b", key: "brakes_sb", unit: "m" },
      { tex: "v", key: "brakes_v", unit: "m/s" },
      { tex: String.raw`\mu`, key: "brakes_mu" },
      { tex: "g", key: "brakes_g", unit: "m/s²" },
    ],
  },
  thirty: {
    tex: String.raw`s_1 = v_1\,t + \frac{v_1^2}{2\,\mu\,g} < v_2\,t \quad\Rightarrow\quad v_r = v_2`,
    symbols: [
      { tex: "s_1", key: "brakes_s1", unit: "m" },
      { tex: "v_1", key: "brakes_v1", unit: "m/s" },
      { tex: "v_2", key: "brakes_v2", unit: "m/s" },
      { tex: "v_r", key: "brakes_vr", unit: "m/s" },
      { tex: "t", key: "brakes_t", unit: "s" },
      { tex: String.raw`\mu`, key: "brakes_mu" },
      { tex: "g", key: "brakes_g", unit: "m/s²" },
    ],
  },
  ice: {
    tex: String.raw`v_r = \sqrt{v_2^2 - v_1^2}`,
    symbols: [
      { tex: "v_r", key: "brakes_vr", unit: "m/s" },
      { tex: "v_1", key: "brakes_v1", unit: "m/s" },
      { tex: "v_2", key: "brakes_v2", unit: "m/s" },
    ],
  },
  locked: {
    tex: String.raw`\mu = D \sin\bigl(C \arctan(\arctan B)\bigr)`,
    symbols: [
      { tex: String.raw`\mu`, key: "brakes_mu" },
      { tex: "B", key: "brakes_B" },
      { tex: "C", key: "brakes_C" },
      { tex: "D", key: "brakes_D" },
    ],
  },
});
