import { exhibitChecks } from "../check-types";
import cases from "./dyecolour.json";

export const CHECKS = exhibitChecks(cases, {
  phytoene: {
    tex: String.raw`\begin{aligned} \frac{1}{\lambda} = {}&\frac{V_0}{h\,c}\left(1 - \frac{1}{N}\right) \\ &+ \frac{h\,(N + 1)}{8\,m\,c\,L^2} \end{aligned}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "dyecolour_lambda", unit: "m" },
      { tex: "V_0", key: "dyecolour_V0", unit: "J" },
      { tex: "h", key: "dyecolour_h", unit: "J·s" },
      { tex: "c", key: "dyecolour_c", unit: "m/s" },
      { tex: "N", key: "dyecolour_N" },
      { tex: "m", key: "dyecolour_m", unit: "kg" },
      { tex: "L", key: "dyecolour_L", unit: "m" },
    ],
  },
  lycopene: {
    tex: String.raw`\begin{aligned} \frac{1}{\lambda} = {}&\frac{V_0}{h\,c}\left(1 - \frac{1}{N}\right) \\ &+ \frac{h\,(N + 1)}{8\,m\,c\,L^2} \end{aligned}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "dyecolour_lambda", unit: "m" },
      { tex: "V_0", key: "dyecolour_V0", unit: "J" },
      { tex: "h", key: "dyecolour_h", unit: "J·s" },
      { tex: "c", key: "dyecolour_c", unit: "m/s" },
      { tex: "N", key: "dyecolour_N" },
      { tex: "m", key: "dyecolour_m", unit: "kg" },
      { tex: "L", key: "dyecolour_L", unit: "m" },
    ],
  },
  lutein: {
    tex: String.raw`\begin{aligned} \frac{1}{\lambda} = {}&\frac{V_0}{h\,c}\left(1 - \frac{1}{N}\right) \\ &+ \frac{h\,(N + 1)}{8\,m\,c\,L^2} \end{aligned}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "dyecolour_lambda", unit: "m" },
      { tex: "V_0", key: "dyecolour_V0", unit: "J" },
      { tex: "h", key: "dyecolour_h", unit: "J·s" },
      { tex: "c", key: "dyecolour_c", unit: "m/s" },
      { tex: "N", key: "dyecolour_N" },
      { tex: "m", key: "dyecolour_m", unit: "kg" },
      { tex: "L", key: "dyecolour_L", unit: "m" },
    ],
  },
  kuhn: {
    tex: String.raw`\begin{aligned} \frac{1}{\lambda} = {}&\frac{V_0}{h\,c}\left(1 - \frac{1}{N}\right) \\ &+ \frac{h\,(N + 1)}{8\,m\,c\,L^2} \end{aligned}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "dyecolour_lambda", unit: "m" },
      { tex: "V_0", key: "dyecolour_V0", unit: "J" },
      { tex: "h", key: "dyecolour_h", unit: "J·s" },
      { tex: "c", key: "dyecolour_c", unit: "m/s" },
      { tex: "N", key: "dyecolour_N" },
      { tex: "m", key: "dyecolour_m", unit: "kg" },
      { tex: "L", key: "dyecolour_L", unit: "m" },
    ],
  },
  levels: {
    tex: String.raw`E_\text{K} = \frac{h^2\,(N + 1)}{8\,m\,L^2}`,
    symbols: [
      { tex: String.raw`E_\text{K}`, key: "dyecolour_box", unit: "J" },
      { tex: "h", key: "dyecolour_h", unit: "J·s" },
      { tex: "N", key: "dyecolour_N" },
      { tex: "m", key: "dyecolour_m", unit: "kg" },
      { tex: "L", key: "dyecolour_L", unit: "m" },
    ],
  },
  carrot: {
    tex: String.raw`A = \varepsilon\,q\,d`,
    symbols: [
      { tex: "A", key: "dyecolour_A" },
      { tex: String.raw`\varepsilon`, key: "dyecolour_eps", unit: "L/(mol·cm)" },
      { tex: "q", key: "dyecolour_conc", unit: "mol/L" },
      { tex: "d", key: "dyecolour_d", unit: "cm" },
    ],
  },
});
