import { exhibitChecks } from "../check-types";
import cases from "./mobile.json";

export const CHECKS = exhibitChecks(cases, {
  lever: {
    tex: String.raw`p = L\,\frac{r}{\ell + r} = 18 \cdot \frac{4}{2 + 4}`,
    symbols: [
      { tex: "p", key: "mobile_p", unit: "cm" },
      { tex: "L", key: "mobile_L", unit: "cm" },
      { tex: String.raw`\ell`, key: "mobile_l", unit: "g" },
      { tex: "r", key: "mobile_r", unit: "g" },
    ],
  },
  bottom_up: {
    tex: String.raw`p = L\,\frac{r}{\ell + r} = 40 \cdot \frac{12}{3 + 12}`,
    symbols: [
      { tex: "p", key: "mobile_p", unit: "cm" },
      { tex: "L", key: "mobile_L", unit: "cm" },
      { tex: String.raw`\ell`, key: "mobile_l", unit: "g" },
      { tex: "r", key: "mobile_r", unit: "g" },
    ],
  },
  gram: {
    tex: String.raw`\begin{aligned} \tan\theta &= \frac{x}{h} = \frac{1.8}{6} \\ x &= \frac{r\,(L - p) - \ell\,p}{\ell + r} \\ &= \frac{2 \cdot 9 - 3 \cdot 3}{5} \end{aligned}`,
    symbols: [
      { tex: String.raw`\theta`, key: "mobile_theta", unit: "°" },
      { tex: "x", key: "mobile_x", unit: "cm" },
      { tex: "h", key: "mobile_h", unit: "cm" },
      { tex: "r", key: "mobile_r", unit: "g" },
      { tex: String.raw`\ell`, key: "mobile_l", unit: "g" },
      { tex: "L", key: "mobile_L", unit: "cm" },
      { tex: "p", key: "mobile_p", unit: "cm" },
    ],
  },
  bail: {
    tex: String.raw`\begin{aligned} \tan\theta &= \frac{x}{h} = \frac{1.54}{12} \\ x &= \frac{r\,(L - p) - \ell\,p}{\ell + r} \\ &= \frac{7 \cdot 20 - 6 \cdot 20}{13} \end{aligned}`,
    symbols: [
      { tex: String.raw`\theta`, key: "mobile_theta", unit: "°" },
      { tex: "x", key: "mobile_x", unit: "cm" },
      { tex: "h", key: "mobile_h", unit: "cm" },
      { tex: "r", key: "mobile_r", unit: "g" },
      { tex: String.raw`\ell`, key: "mobile_l", unit: "g" },
      { tex: "L", key: "mobile_L", unit: "cm" },
      { tex: "p", key: "mobile_p", unit: "cm" },
    ],
  },
  heavy_rod: {
    tex: String.raw`\begin{aligned} p &= L\,\frac{r + \frac{m}{2}}{\ell + r + m} \\ &= 18 \cdot \frac{4 + 0.9}{2 + 4 + 1.8} \end{aligned}`,
    symbols: [
      { tex: "p", key: "mobile_p", unit: "cm" },
      { tex: "L", key: "mobile_L", unit: "cm" },
      { tex: "r", key: "mobile_r", unit: "g" },
      { tex: "m", key: "mobile_m", unit: "g" },
      { tex: String.raw`\ell`, key: "mobile_l", unit: "g" },
    ],
  },
  lowest: {
    tex: String.raw`\begin{aligned} E = -g\,\big(&(r(L - p) - \ell p)\sin\theta \\ &+ (\ell + r)\,h\cos\theta\big) \end{aligned}`,
    symbols: [
      { tex: "E", key: "mobile_E", unit: "J" },
      { tex: "g", key: "mobile_g", unit: "m/s²" },
      { tex: String.raw`\ell`, key: "mobile_l", unit: "kg" },
      { tex: "r", key: "mobile_r", unit: "kg" },
      { tex: "L", key: "mobile_L", unit: "m" },
      { tex: "p", key: "mobile_p", unit: "m" },
      { tex: "h", key: "mobile_h", unit: "m" },
      { tex: String.raw`\theta`, key: "mobile_theta", unit: "°" },
    ],
  },
});
