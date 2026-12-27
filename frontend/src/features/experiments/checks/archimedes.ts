import { exhibitChecks } from "../check-types";
import cases from "./archimedes.json";

const V = { tex: "V", key: "archimedes_V", unit: "cm³" };
const K = { tex: "K", key: "archimedes_K", unit: "cm³" };
const Z = { tex: "Z", key: "archimedes_Z", unit: "cm³" };
const R = { tex: "r", key: "archimedes_r", unit: "cm" };
const Y = { tex: "y", key: "archimedes_y", unit: "cm" };
const X = { tex: "x", key: "archimedes_x", unit: "cm" };
const H = { tex: "h", key: "archimedes_h", unit: "cm" };

export const CHECKS = exhibitChecks(cases, {
  ball: { tex: String.raw`\frac{Z}{V} = \frac{3}{2}`, symbols: [Z, V] },
  cone: { tex: String.raw`\frac{Z}{K} = 3`, symbols: [Z, K] },
  slice: { tex: String.raw`\frac{\pi (r^2 - y^2)}{\pi r^2}`, symbols: [R, Y] },
  lever: { tex: String.raw`\frac{x}{h}`, symbols: [X, H] },
  cap: { tex: String.raw`V = \frac{\pi x^2}{3}\,(3r - x)`, symbols: [V, X, R] },
  long: { tex: String.raw`V = \frac{2}{3}\,\pi r^2 h`, symbols: [V, R, H] },
});
