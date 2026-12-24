import { exhibitChecks } from "../check-types";
import cases from "./gecko.json";

export const CHECKS = exhibitChecks(cases, {
  hair: {
    tex: String.raw`\frac{F}{N} = \frac{3}{2}\,\frac{W}{N}\,\sqrt{\pi\,A\,n}`,
    symbols: [
      { tex: "F", key: "gecko_F", unit: "N" },
      { tex: "N", key: "gecko_N" },
      { tex: "W", key: "gecko_W", unit: "J/m²" },
      { tex: "A", key: "gecko_A", unit: "m²" },
      { tex: "n", key: "gecko_n" },
    ],
  },
  toe: {
    tex: String.raw`\frac{F}{A} = \frac{3}{2}\,W\,\sqrt{\frac{\pi\,n}{A}}`,
    symbols: [
      { tex: "F", key: "gecko_F", unit: "N" },
      { tex: "A", key: "gecko_A", unit: "m²" },
      { tex: "W", key: "gecko_W", unit: "J/m²" },
      { tex: "n", key: "gecko_n" },
    ],
  },
  stress: {
    tex: String.raw`\frac{F}{A} = \frac{3}{2}\,\frac{W}{R}`,
    symbols: [
      { tex: "F", key: "gecko_F", unit: "N" },
      { tex: "A", key: "gecko_A", unit: "m²" },
      { tex: "W", key: "gecko_W", unit: "J/m²" },
      { tex: "R", key: "gecko_R", unit: "m" },
    ],
  },
  hundred: {
    tex: String.raw`F' = \sqrt{n}\,F`,
    symbols: [
      { tex: "F'", key: "gecko_F1", unit: "N" },
      { tex: "n", key: "gecko_n" },
      { tex: "F", key: "gecko_F", unit: "N" },
    ],
  },
  threshold: {
    tex: String.raw`R = \frac{3}{2}\,\frac{W\,A}{m\,g}, \qquad n = \frac{A}{\pi\,R^2}`,
    symbols: [
      { tex: "R", key: "gecko_R", unit: "m" },
      { tex: "W", key: "gecko_W", unit: "J/m²" },
      { tex: "A", key: "gecko_A", unit: "m²" },
      { tex: "m", key: "gecko_m", unit: "kg" },
      { tex: "g", key: "gecko_g", unit: "m/s²" },
      { tex: "n", key: "gecko_n" },
    ],
  },
});
