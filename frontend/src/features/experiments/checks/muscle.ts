import { exhibitChecks } from "../check-types";
import cases from "./muscle.json";

export const CHECKS = exhibitChecks(cases, {
  usual: {
    tex: String.raw`\frac{F^*}{F_0} = \frac{a}{F_0}\left(\sqrt{1 + \frac{F_0}{a}} - 1\right)`,
    symbols: [
      { tex: "F^*", key: "muscle_best", unit: "g" },
      { tex: "F_0", key: "muscle_F0", unit: "g" },
      { tex: "a", key: "muscle_a", unit: "g" },
    ],
  },
  table: {
    tex: String.raw`\frac{F^*}{F_0} = \frac{a}{F_0}\left(\sqrt{1 + \frac{F_0}{a}} - 1\right)`,
    symbols: [
      { tex: "F^*", key: "muscle_best", unit: "g" },
      { tex: "F_0", key: "muscle_F0", unit: "g" },
      { tex: "a", key: "muscle_a", unit: "g" },
    ],
  },
  forty: {
    tex: String.raw`v = \frac{(F_0 + a)\,b}{F + a} - b`,
    symbols: [
      { tex: "v", key: "muscle_v", unit: "cm/s" },
      { tex: "F", key: "muscle_F", unit: "g" },
      { tex: "F_0", key: "muscle_F0", unit: "g" },
      { tex: "a", key: "muscle_a", unit: "g" },
      { tex: "b", key: "muscle_b", unit: "cm/s" },
    ],
  },
  circle: {
    tex: String.raw`v = \frac{(F_0 + a)\,b}{F + a} - b`,
    symbols: [
      { tex: "v", key: "muscle_v", unit: "cm/s" },
      { tex: "F", key: "muscle_F", unit: "g" },
      { tex: "F_0", key: "muscle_F0", unit: "g" },
      { tex: "a", key: "muscle_a", unit: "g" },
      { tex: "b", key: "muscle_b", unit: "cm/s" },
    ],
  },
  review: {
    tex: String.raw`\frac{F^*}{F_0} = \frac{a}{F_0}\left(\sqrt{1 + \frac{F_0}{a}} - 1\right)`,
    symbols: [
      { tex: "F^*", key: "muscle_best", unit: "g" },
      { tex: "F_0", key: "muscle_F0", unit: "g" },
      { tex: "a", key: "muscle_a", unit: "g" },
    ],
  },
  gear: {
    tex: String.raw`P^* = b\left(\sqrt{F_0 + a} - \sqrt{a}\right)^2`,
    symbols: [
      { tex: "P^*", key: "muscle_top", unit: "mW" },
      { tex: "b", key: "muscle_b", unit: "cm/s" },
      { tex: "F_0", key: "muscle_F0", unit: "g" },
      { tex: "a", key: "muscle_a", unit: "g" },
    ],
  },
});
