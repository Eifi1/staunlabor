import { exhibitChecks } from "../check-types";
import cases from "./earbones.json";

const T = { tex: "T", key: "earbones_T" };
const AIR = { tex: "Z_1", key: "earbones_Z1", unit: "Pa·s/m" };
const INNER = { tex: String.raw`Z_\text{i}`, key: "earbones_Zi", unit: "Pa·s/m³" };
const GAIN = { tex: "G", key: "earbones_G" };
const AREAS = [
  { tex: "A_1", key: "earbones_A1", unit: "m²" },
  { tex: "A_2", key: "earbones_A2", unit: "m²" },
];
const LEVER = { tex: "h", key: "earbones_h" };

export const CHECKS = exhibitChecks(cases, {
  water: {
    tex: String.raw`T = \frac{4\,Z_1 Z_2}{(Z_1 + Z_2)^2}`,
    symbols: [T, AIR, { tex: "Z_2", key: "earbones_Z2", unit: "Pa·s/m" }],
  },
  areas: { tex: String.raw`G = \frac{A_1}{A_2}`, symbols: [GAIN, ...AREAS] },
  lever: { tex: String.raw`G = h\,\frac{A_1}{A_2}`, symbols: [GAIN, LEVER, ...AREAS] },
  decibels: {
    tex: String.raw`L = 20 \log_{10}\left(h\,\frac{A_1}{A_2}\right)`,
    symbols: [{ tex: "L", key: "earbones_L", unit: "dB" }, LEVER, ...AREAS],
  },
  share: {
    tex: String.raw`\begin{aligned} Z &= \frac{Z_\text{i}\, A_2^2}{h^2 A_1} \\ T &= \frac{4\,Z_1 Z}{(Z_1 + Z)^2} \end{aligned}`,
    symbols: [T, AIR, { tex: "Z", key: "earbones_Z", unit: "Pa·s/m" }, INNER, LEVER, ...AREAS],
  },
  match: {
    tex: String.raw`A_1 = \frac{Z_\text{i}\, A_2^2}{h^2 Z_1}`,
    symbols: [...AREAS, INNER, LEVER, AIR],
  },
});
