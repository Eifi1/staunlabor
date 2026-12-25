import { exhibitChecks } from "../check-types";
import cases from "./boatwalk.json";

const X = { tex: "X", key: "boatwalk_X", unit: "m" };
const L = { tex: "L", key: "boatwalk_L", unit: "m" };
const MASSES = [
  { tex: "m", key: "boatwalk_m", unit: "kg" },
  { tex: "M", key: "boatwalk_M", unit: "kg" },
];

export const CHECKS = exhibitChecks(cases, {
  canoe: {
    tex: String.raw`-X = \frac{m\,L}{m + M}`,
    symbols: [X, L, ...MASSES],
  },
  twice: {
    tex: String.raw`\frac{L + X}{-X} = \frac{M}{m}`,
    symbols: [X, L, ...MASSES],
  },
  centre: {
    tex: String.raw`X + \frac{m\,L}{m + M} = 0`,
    symbols: [X, L, ...MASSES],
  },
  closed: {
    tex: String.raw`\begin{gathered} -X = \frac{m\,\bar u\,\tau}{m + M}\left(1 - e^{-T/\tau}\right) \\ {}\cdot\frac{\omega^2\tau^2}{1 + \omega^2\tau^2} \\ \tau = \frac{m + M}{b}, \quad \omega = \frac{2\pi}{T} \end{gathered}`,
    symbols: [
      X,
      ...MASSES,
      { tex: String.raw`\bar u`, key: "boatwalk_u", unit: "m/s" },
      { tex: String.raw`\tau`, key: "boatwalk_tau", unit: "s" },
      { tex: "T", key: "boatwalk_T", unit: "s" },
      { tex: String.raw`\omega`, key: "boatwalk_omega", unit: "1/s" },
      { tex: "b", key: "boatwalk_b", unit: "kg/s" },
    ],
  },
  back: {
    tex: String.raw`X \to 0`,
    symbols: [X],
  },
  towed: {
    tex: String.raw`\frac{F(V_2)}{F(V_1)} = \left(\frac{V_2}{V_1}\right)^{1.9}`,
    symbols: [
      { tex: "F", key: "boatwalk_F", unit: "N" },
      { tex: "V_1, V_2", key: "boatwalk_V", unit: "m/s" },
    ],
  },
});
