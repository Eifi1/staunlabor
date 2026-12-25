import { exhibitChecks } from "../check-types";
import cases from "./moonbrake.json";

export const CHECKS = exhibitChecks(cases, {
  meeting: {
    tex: String.raw`\omega(a) = n(a) \ \Rightarrow\ T = \frac{2\pi}{n} = \frac{2\pi}{\omega}`,
    symbols: [
      { tex: String.raw`\omega`, key: "moonbrake_omega", unit: "rad/s" },
      { tex: "n", key: "moonbrake_n", unit: "rad/s" },
      { tex: "a", key: "moonbrake_a", unit: "m" },
      { tex: "T", key: "moonbrake_T", unit: "d" },
    ],
  },
  rocks: {
    tex: String.raw`D = \frac{Y\,\omega}{2\pi} - 1, \qquad \omega = \frac{L - L_M(a)}{C}`,
    symbols: [
      { tex: "D", key: "moonbrake_D" },
      { tex: "Y", key: "moonbrake_Y", unit: "s" },
      { tex: String.raw`\omega`, key: "moonbrake_omega", unit: "rad/s" },
      { tex: "L", key: "moonbrake_L", unit: "kg·m²/s" },
      { tex: "L_M", key: "moonbrake_LM", unit: "kg·m²/s" },
      { tex: "a", key: "moonbrake_a", unit: "m" },
      { tex: "C", key: "moonbrake_C", unit: "kg·m²" },
    ],
  },
  close: {
    tex: String.raw`T = \frac{2}{13}\,\frac{a_0}{\dot a_0}`,
    symbols: [
      { tex: "T", key: "moonbrake_close", unit: "Ga" },
      { tex: "a_0", key: "moonbrake_a0", unit: "m" },
      { tex: String.raw`\dot a_0`, key: "moonbrake_adot", unit: "m/a" },
    ],
  },
  to_moon: {
    tex: String.raw`W = \frac{L_M}{2}\,\frac{\dot a}{a}\,n`,
    symbols: [
      { tex: "W", key: "moonbrake_W", unit: "W" },
      { tex: "L_M", key: "moonbrake_LM", unit: "kg·m²/s" },
      { tex: String.raw`\dot a`, key: "moonbrake_adot", unit: "m/s" },
      { tex: "a", key: "moonbrake_a", unit: "m" },
      { tex: "n", key: "moonbrake_n", unit: "rad/s" },
    ],
  },
  longer: {
    tex: String.raw`\dot P = \frac{P}{C\,\omega}\,\frac{L_M}{2}\,\frac{\dot a}{a}`,
    symbols: [
      { tex: String.raw`\dot P`, key: "moonbrake_Pdot", unit: "s/s" },
      { tex: "P", key: "moonbrake_P", unit: "s" },
      { tex: "C", key: "moonbrake_C", unit: "kg·m²" },
      { tex: String.raw`\omega`, key: "moonbrake_omega", unit: "rad/s" },
      { tex: "L_M", key: "moonbrake_LM", unit: "kg·m²/s" },
      { tex: String.raw`\dot a`, key: "moonbrake_adot", unit: "m/s" },
      { tex: "a", key: "moonbrake_a", unit: "m" },
    ],
  },
  month: {
    tex: String.raw`T = 2\pi\sqrt{\frac{a^3}{G(M + m)}}`,
    symbols: [
      { tex: "T", key: "moonbrake_month", unit: "s" },
      { tex: "a", key: "moonbrake_a", unit: "m" },
      { tex: "G(M + m)", key: "moonbrake_GM", unit: "m³/s²" },
    ],
  },
});
