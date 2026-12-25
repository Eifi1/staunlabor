import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./chair.json";

const D12: CheckSymbol = { tex: "d_1, d_2", key: "d12", unit: "m" };
const PHI: CheckSymbol = { tex: String.raw`\varphi`, key: "phi", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  one_picture: {
    tex: String.raw`(x,\ y) = \left(\frac{f X}{Z},\ \frac{f Y}{Z}\right)`,
    symbols: [
      { tex: "x, y", key: "xy", unit: "m" },
      { tex: "X, Y, Z", key: "XYZ", unit: "m" },
      { tex: "f", key: "focal", unit: "m" },
    ],
  },
  straight_rods: {
    tex: String.raw`P' = E + \frac{P - E}{1 + w\cdot(P - E)}`,
    symbols: [
      { tex: "P", key: "P", unit: "m" },
      { tex: "E", key: "eye", unit: "m" },
      { tex: "w", key: "w", unit: "1/m" },
    ],
  },
  parallax: {
    tex: String.raw`\delta = \frac{\alpha}{\sin\varphi\,\left|\frac{1}{d_1} - \frac{1}{d_2}\right|}, \qquad \alpha = 1'`,
    symbols: [
      { tex: String.raw`\delta`, key: "delta", unit: "m" },
      { tex: String.raw`\alpha`, key: "alpha", unit: "rad" },
      PHI,
      D12,
    ],
  },
  second_eye: {
    tex: String.raw`\eta \approx b\,\sin\varphi\,\left|\frac{1}{d_1} - \frac{1}{d_2}\right|`,
    symbols: [{ tex: String.raw`\eta`, key: "eta", unit: "rad" }, { tex: "b", key: "b", unit: "m" }, PHI, D12],
  },
});
