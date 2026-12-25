import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./radiodish.json";

const DEC: CheckSymbol = { tex: String.raw`\delta`, key: "radiodish_delta", unit: "°" };
const HOUR: CheckSymbol = { tex: "H", key: "radiodish_H", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  finest: {
    tex: String.raw`\theta = \frac{\lambda}{B}`,
    symbols: [
      { tex: String.raw`\theta`, key: "radiodish_theta", unit: "rad" },
      { tex: String.raw`\lambda`, key: "radiodish_lambda", unit: "m" },
      { tex: "B", key: "radiodish_B", unit: "m" },
    ],
  },
  longest: {
    tex: String.raw`B = \sqrt{E^2 + N^2}`,
    symbols: [
      { tex: "B", key: "radiodish_B", unit: "m" },
      { tex: "E", key: "radiodish_E", unit: "m" },
      { tex: "N", key: "radiodish_N", unit: "m" },
    ],
  },
  pairs: {
    tex: String.raw`p = \frac{n^2 - n}{2}`,
    symbols: [
      { tex: "p", key: "radiodish_p" },
      { tex: "n", key: "radiodish_n" },
    ],
  },
  pole: {
    tex: String.raw`h = -\delta`,
    symbols: [{ tex: "h", key: "radiodish_h", unit: "°" }, DEC],
  },
  apart: {
    tex: String.raw`\begin{aligned}
      B &= \sqrt{|\vec b|^2 - (\vec b \cdot \vec s)^2} \\
      \vec s &= \begin{pmatrix} \cos\delta \cos H \\ -\cos\delta \sin H \\ \sin\delta \end{pmatrix}
    \end{aligned}`,
    symbols: [
      { tex: "B", key: "radiodish_B", unit: "m" },
      { tex: String.raw`\vec b`, key: "radiodish_b", unit: "m" },
      { tex: String.raw`\vec s`, key: "radiodish_s" },
      DEC,
      HOUR,
    ],
  },
  shared: {
    tex: String.raw`\cos t = \frac{\sin h - \sin\varphi \sin\delta}{\cos\varphi \cos\delta}`,
    symbols: [
      { tex: "t", key: "radiodish_t", unit: "°" },
      { tex: "h", key: "radiodish_least", unit: "°" },
      { tex: String.raw`\varphi`, key: "radiodish_phi", unit: "°" },
      DEC,
    ],
  },
});
