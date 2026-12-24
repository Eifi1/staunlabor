import { exhibitChecks } from "../check-types";
import cases from "./transit.json";

export const CHECKS = exhibitChecks(cases, {
  depth: {
    tex: String.raw`\delta = 1 - F = 1 - 0.9835`,
    symbols: [
      { tex: String.raw`\delta`, key: "transit_delta" },
      { tex: "F", key: "transit_F" },
    ],
  },
  duration: {
    tex: String.raw`T = 2 \cdot 6.5\ \text{h} \approx \frac{P\,R_*}{\pi\,a}`,
    symbols: [
      { tex: "T", key: "transit_T", unit: "h" },
      { tex: "P", key: "transit_P", unit: "h" },
      { tex: "R_*", key: "transit_Rs", unit: "m" },
      { tex: "a", key: "transit_a", unit: "m" },
    ],
  },
  distance: {
    tex: String.raw`a = \sqrt[3]{\frac{G M\,P^2}{4\pi^2}}`,
    symbols: [
      { tex: "a", key: "transit_a", unit: "m" },
      { tex: "G", key: "transit_G", unit: "m³/(kg·s²)" },
      { tex: "M", key: "transit_M", unit: "kg" },
      { tex: "P", key: "transit_P", unit: "s" },
    ],
  },
  wobble: {
    tex: String.raw`K = \frac{2\pi a}{P}\,\frac{m}{M + m}\,\cos j`,
    symbols: [
      { tex: "K", key: "transit_K", unit: "m/s" },
      { tex: "a", key: "transit_a", unit: "m" },
      { tex: "P", key: "transit_P", unit: "s" },
      { tex: "m, M", key: "transit_masses", unit: "kg" },
      { tex: "j", key: "transit_j", unit: "°" },
    ],
  },
  middle: {
    tex: String.raw`\begin{gathered} \delta = \frac{(R_p/R_*)^2}{0.805} \\ \frac{R_p}{R_*} = \frac{6371\ \text{km}}{695\,700\ \text{km}} \end{gathered}`,
    symbols: [
      { tex: String.raw`\delta`, key: "transit_delta" },
      { tex: "R_p", key: "transit_Rp", unit: "km" },
      { tex: "R_*", key: "transit_Rs", unit: "km" },
    ],
  },
  signal: {
    tex: String.raw`S = \frac{\bar\delta}{29 \cdot 10^{-6}} \sqrt{\frac{T}{6.5\ \text{h}}}`,
    symbols: [
      { tex: "S", key: "transit_S" },
      { tex: String.raw`\bar\delta`, key: "transit_mean" },
      { tex: "T", key: "transit_T", unit: "h" },
    ],
  },
});
