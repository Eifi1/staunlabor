import { exhibitChecks } from "../check-types";
import cases from "./teleportation.json";

const F = { tex: "F", key: "teleportation_F" };
const V = { tex: "V", key: "teleportation_V" };

export const CHECKS = exhibitChecks(cases, {
  quarter: {
    tex: String.raw`p = \left(\frac{1}{2}\right)^{2} = \frac{1}{4}`,
    symbols: [{ tex: "p", key: "teleportation_p" }],
  },
  arrives: {
    tex: String.raw`F = 1`,
    symbols: [F],
  },
  silent: {
    tex: String.raw`F = \frac{1}{4} \sum_{k=1}^{4} \frac{1 + \vec s \cdot \vec r_k}{2} = \frac{1}{2}`,
    symbols: [
      F,
      { tex: String.raw`\vec s`, key: "teleportation_s" },
      { tex: String.raw`\vec r_k`, key: "teleportation_r" },
    ],
  },
  half: {
    tex: String.raw`F = \frac{1 + V}{2}, \quad V = \frac{1}{2}`,
    symbols: [F, V],
  },
  limit: {
    tex: String.raw`\frac{1 + V}{2} = \frac{2}{3} \;\Longleftrightarrow\; V = \frac{1}{3}`,
    symbols: [V],
  },
  light: {
    tex: String.raw`t = \frac{d}{c}`,
    symbols: [
      { tex: "t", key: "teleportation_t", unit: "ms" },
      { tex: "d", key: "teleportation_d", unit: "m" },
      { tex: "c", key: "teleportation_c", unit: "m/s" },
    ],
  },
});
