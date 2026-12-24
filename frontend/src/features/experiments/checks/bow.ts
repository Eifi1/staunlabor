import { exhibitChecks } from "../check-types";
import cases from "./bow.json";

export const CHECKS = exhibitChecks(cases, {
  stored: {
    tex: String.raw`W = \sum \tfrac12\,(F_i + F_{i+1})\,\Delta x`,
    symbols: [
      { tex: "W", key: "bow_W", unit: "J" },
      { tex: "F_i", key: "bow_F", unit: "N" },
      { tex: String.raw`\Delta x`, key: "bow_dx", unit: "m" },
    ],
  },
  speed: {
    tex: String.raw`v = \sqrt{\frac{2W}{m + K}}`,
    symbols: [
      { tex: "v", key: "bow_v", unit: "m/s" },
      { tex: "W", key: "bow_W", unit: "J" },
      { tex: "m", key: "bow_m", unit: "kg" },
      { tex: "K", key: "bow_K", unit: "kg" },
    ],
  },
  share: {
    tex: String.raw`\varepsilon = \frac{m}{m + K}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "bow_eps" },
      { tex: "m", key: "bow_m", unit: "kg" },
      { tex: "K", key: "bow_K", unit: "kg" },
    ],
  },
  time: {
    tex: String.raw`t \approx \frac{2D}{v}`,
    symbols: [
      { tex: "t", key: "bow_t", unit: "s" },
      { tex: "D", key: "bow_D", unit: "m" },
      { tex: "v", key: "bow_v", unit: "m/s" },
    ],
  },
  heavy: {
    tex: String.raw`\varepsilon = \frac{m}{m + K}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "bow_eps" },
      { tex: "m", key: "bow_m", unit: "kg" },
      { tex: "K", key: "bow_K", unit: "kg" },
    ],
  },
});
