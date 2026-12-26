import { exhibitChecks } from "../check-types";
import cases from "./rollingshutter.json";

const F = { tex: "f", key: "rollingshutter_f", unit: "Hz" };
const FPS = { tex: "F", key: "rollingshutter_F", unit: "Hz" };
const T = { tex: "T", key: "rollingshutter_T", unit: "s" };
const N = { tex: "n", key: "rollingshutter_n" };
const E = { tex: "E", key: "rollingshutter_E", unit: "s" };
const Q = { tex: "q", key: "rollingshutter_q" };
const S = { tex: "s", key: "rollingshutter_s", unit: "Hz" };
const WHOLE = { tex: "N", key: "rollingshutter_N" };
const V = { tex: "v", key: "rollingshutter_v", unit: "1/s" };
const A = { tex: "a", key: "rollingshutter_a" };

export const CHECKS = exhibitChecks(cases, {
  vga: { tex: String.raw`n = f\,T`, symbols: [N, F, T] },
  cycle: { tex: String.raw`E = \frac1f \;\Rightarrow\; q = 0`, symbols: [E, F, Q] },
  still: { tex: String.raw`f = N F \;\Rightarrow\; v = 0`, symbols: [F, WHOLE, FPS, V] },
  passes: { tex: String.raw`s = \min_N\,|f - N F|`, symbols: [S, F, WHOLE, FPS] },
  lamp: {
    tex: String.raw`\begin{aligned}a &= \pi f E\\ q &= 1 - \frac{a - \sin a}{a + \sin a}\end{aligned}`,
    symbols: [Q, A, F, E],
  },
  climb: { tex: String.raw`v = \frac{f - N F}{f\,T}`, symbols: [V, F, WHOLE, FPS, T] },
});
