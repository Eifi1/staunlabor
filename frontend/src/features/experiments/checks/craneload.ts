import { exhibitChecks } from "../check-types";
import cases from "./craneload.json";

const HALF = { tex: "T/2", key: "craneload_half", unit: "s" };
const ROPE = { tex: "L", key: "craneload_L", unit: "m" };
const GRAVITY = { tex: "g", key: "craneload_g", unit: "m/s²" };
const LEFT = { tex: "A", key: "craneload_A", unit: "m" };
const WIDTH = { tex: "I", key: "craneload_I" };
const SPEED = { tex: "v", key: "craneload_v", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  half: {
    tex: String.raw`\frac{T}{2} = \pi\,\sqrt{\frac{L}{g}}`,
    symbols: [HALF, ROPE, GRAVITY],
  },
  still: {
    tex: String.raw`A = 0`,
    symbols: [LEFT],
  },
  two: {
    tex: String.raw`I_2 = 0.06`,
    symbols: [{ ...WIDTH, tex: "I_2" }],
  },
  three: {
    tex: String.raw`I_3 = 0.29`,
    symbols: [{ ...WIDTH, tex: "I_3" }],
  },
  swing: {
    tex: String.raw`A = v\,\sqrt{\frac{L}{g}}`,
    symbols: [LEFT, SPEED, ROPE, GRAVITY],
  },
  later: {
    tex: String.raw`d = \tfrac12 \cdot \frac{T}{2}`,
    symbols: [{ tex: "d", key: "craneload_d", unit: "s" }, HALF],
  },
});
