import { exhibitChecks } from "../check-types";
import cases from "./bottles.json";

export const CHECKS = exhibitChecks(cases, {
  inta: {
    tex: String.raw`f_H = \frac{v}{2\pi}\sqrt{\frac{A}{V_0\,L_\text{eq}}}, \qquad V_0 = 2.92\ \text{L},\ A = 8.3\ \text{cm}^2,\ L_\text{eq} = 10.5\ \text{cm},\ v = 343\ \text{m/s}`,
    symbols: [
      { tex: "f_H", key: "bottles_fH", unit: "Hz" },
      { tex: "v", key: "bottles_v", unit: "m/s" },
      { tex: "A", key: "bottles_A", unit: "m²" },
      { tex: "V_0", key: "bottles_V", unit: "m³" },
      { tex: String.raw`L_\text{eq}`, key: "bottles_Leq", unit: "m" },
    ],
  },
  tea: {
    tex: String.raw`f = \frac{c}{2\pi}\sqrt{\frac{A}{V\,L'}}, \quad L' = L + 1.5\,a, \qquad c = 345\ \text{m/s},\ V = 435\ \text{cm}^3,\ a = 14.5\ \text{mm},\ L = 70\ \text{mm}`,
    symbols: [
      { tex: "f", key: "bottles_fH", unit: "Hz" },
      { tex: "c", key: "bottles_c", unit: "m/s" },
      { tex: "A", key: "bottles_A", unit: "m²" },
      { tex: "V", key: "bottles_V", unit: "m³" },
      { tex: "L'", key: "bottles_Leq", unit: "m" },
      { tex: "L", key: "bottles_L", unit: "m" },
      { tex: "a", key: "bottles_a", unit: "m" },
    ],
  },
  sprite: {
    tex: String.raw`x \tan x = \frac{A\,L'}{V}, \quad f = \frac{x\,c}{2\pi L'}, \quad L' = L + 1.5\,r, \qquad V = 2\ \text{L},\ 2r = 0.875\ \text{in},\ L = 1.2\ \text{in}, \quad f_m = 106\ \text{Hz}`,
    symbols: [
      { tex: "x", key: "bottles_x" },
      { tex: "f", key: "bottles_f", unit: "Hz" },
      { tex: "f_m", key: "bottles_fm", unit: "Hz" },
      { tex: "c", key: "bottles_c", unit: "m/s" },
      { tex: "A", key: "bottles_A", unit: "m²" },
      { tex: "V", key: "bottles_V", unit: "m³" },
      { tex: "L'", key: "bottles_Leq", unit: "m" },
      { tex: "L", key: "bottles_L", unit: "m" },
      { tex: "r", key: "bottles_a", unit: "m" },
    ],
  },
  octave: {
    tex: String.raw`\frac{f_H(V/4)}{f_H(V)} = \sqrt{\frac{V}{V/4}} = 2 = \left(\sqrt[12]{2}\right)^{12}`,
    symbols: [
      { tex: "f_H", key: "bottles_fH", unit: "Hz" },
      { tex: "V", key: "bottles_V", unit: "m³" },
    ],
  },
  end: {
    tex: String.raw`L' - L = 1.5\,r, \qquad \Delta_\text{out} + \Delta_\text{in} = 0.6133\,r + 0.82\,r = 1.4333\,r`,
    symbols: [
      { tex: "L' - L", key: "bottles_end", unit: "m" },
      { tex: String.raw`\Delta_\text{out}, \Delta_\text{in}`, key: "bottles_ends", unit: "m" },
      { tex: "r", key: "bottles_a", unit: "m" },
    ],
  },
  series: {
    tex: String.raw`x \tan x = q = \frac{A\,L'}{V} \;\Rightarrow\; x^2 \approx \frac{q}{1 + q/3}, \quad f \approx \frac{f_H}{\sqrt{1 + q/3}}, \qquad V = \tfrac14 \cdot 750\ \text{cm}^3`,
    symbols: [
      { tex: "x", key: "bottles_x" },
      { tex: "q", key: "bottles_q" },
      { tex: "f", key: "bottles_f", unit: "Hz" },
      { tex: "f_H", key: "bottles_fH", unit: "Hz" },
      { tex: "A", key: "bottles_A", unit: "m²" },
      { tex: "V", key: "bottles_V", unit: "m³" },
      { tex: "L'", key: "bottles_Leq", unit: "m" },
    ],
  },
});
