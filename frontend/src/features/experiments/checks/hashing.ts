import { exhibitChecks } from "../check-types";
import cases from "./hashing.json";

const first = { tex: "F_0", key: "hashing_f0" };
const start = { tex: "H_0", key: "hashing_h0" };
const bits = { tex: "b", key: "hashing_b" };

export const CHECKS = exhibitChecks(cases, {
  abc: { tex: String.raw`F_0(\text{abc}) = \mathtt{ba7816bf}_{16}`, symbols: [first] },
  empty: { tex: String.raw`F_0(\text{–}) = \mathtt{e3b0c442}_{16}`, symbols: [first] },
  halfway: {
    tex: String.raw`F_0^{(32)} = (H_0 + A_{32}) \bmod 2^{32}`,
    symbols: [{ tex: "F_0^{(32)}", key: "hashing_f32" }, start, { tex: "A_{32}", key: "hashing_a32" }],
  },
  half: { tex: String.raw`\bar{n} = 256 \cdot \tfrac12`, symbols: [{ tex: String.raw`\bar{n}`, key: "hashing_nbar" }] },
  match: { tex: String.raw`N_1 = \frac{1}{2^{-b}} = 2^b`, symbols: [{ tex: "N_1", key: "hashing_n1" }, bits] },
  twins: {
    tex: String.raw`\begin{aligned} N_2 = {} & \sqrt{\frac{\pi M}{2}} + \frac23 \\ & + \frac{1}{12}\sqrt{\frac{\pi}{2M}} - \frac{4}{135M} \\ M = {} & 2^b \end{aligned}`,
    symbols: [{ tex: "N_2", key: "hashing_n2" }, { tex: "M", key: "hashing_m" }, bits],
  },
});
