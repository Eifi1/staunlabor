import { exhibitChecks } from "../check-types";
import cases from "./yoyo.json";

export const CHECKS = exhibitChecks(cases, {
  flat: {
    tex: String.raw`a = \frac{T}{3M}\left(\cos\alpha - \frac{r}{R}\right)`,
    symbols: [
      { tex: "a", key: "yoyo_a", unit: "m/s²" },
      { tex: "T", key: "yoyo_T", unit: "N" },
      { tex: "M", key: "yoyo_M", unit: "kg" },
      { tex: String.raw`\alpha`, key: "yoyo_alpha", unit: "°" },
      { tex: "r", key: "yoyo_r", unit: "m" },
      { tex: "R", key: "yoyo_R", unit: "m" },
    ],
  },
  steep: {
    tex: String.raw`a = -\frac{T\,(r - R\cos\alpha)}{(1 + c)\,m\,R}`,
    symbols: [
      { tex: "a", key: "yoyo_a", unit: "m/s²" },
      { tex: "T", key: "yoyo_T", unit: "N" },
      { tex: "r", key: "yoyo_r", unit: "m" },
      { tex: "R", key: "yoyo_R", unit: "m" },
      { tex: String.raw`\alpha`, key: "yoyo_alpha", unit: "°" },
      { tex: "c", key: "yoyo_c" },
      { tex: "m", key: "yoyo_m", unit: "kg" },
    ],
  },
  turning: {
    tex: String.raw`\cos\alpha_0 = \frac{r}{R}`,
    symbols: [
      { tex: String.raw`\alpha_0`, key: "yoyo_alpha0", unit: "°" },
      { tex: "r", key: "yoyo_r", unit: "m" },
      { tex: "R", key: "yoyo_R", unit: "m" },
    ],
  },
  slip: {
    tex: String.raw`\begin{aligned} &a = \frac{T}{3M}\left(\cos\alpha - \frac{r}{R}\right) \\ &T\cos\alpha - 2M\,a \\ &\quad = \mu\,(2M\,g - T\sin\alpha) \end{aligned}`,
    symbols: [
      { tex: "T", key: "yoyo_T", unit: "N" },
      { tex: "a", key: "yoyo_a", unit: "m/s²" },
      { tex: "M", key: "yoyo_M", unit: "kg" },
      { tex: String.raw`\alpha`, key: "yoyo_alpha", unit: "°" },
      { tex: "r", key: "yoyo_r", unit: "m" },
      { tex: "R", key: "yoyo_R", unit: "m" },
      { tex: String.raw`\mu`, key: "yoyo_mu" },
      { tex: "g", key: "yoyo_g", unit: "m/s²" },
    ],
  },
  slick: {
    tex: String.raw`T = \frac{\mu\,m\,g}{\cos\alpha_0 + \mu\sin\alpha_0}`,
    symbols: [
      { tex: "T", key: "yoyo_T", unit: "N" },
      { tex: String.raw`\mu`, key: "yoyo_mu" },
      { tex: "m", key: "yoyo_m", unit: "kg" },
      { tex: "g", key: "yoyo_g", unit: "m/s²" },
      { tex: String.raw`\alpha_0`, key: "yoyo_alpha0", unit: "°" },
    ],
  },
  work: {
    tex: String.raw`\begin{aligned} T\,x\left(1 - \frac{r}{R}\right) &= \frac{m\,v^2}{2} \\ &\quad + \frac{m\,R^2}{4}\left(\frac{v}{R}\right)^2 \end{aligned}`,
    symbols: [
      { tex: "T", key: "yoyo_T", unit: "N" },
      { tex: "x", key: "yoyo_x", unit: "m" },
      { tex: "r", key: "yoyo_r", unit: "m" },
      { tex: "R", key: "yoyo_R", unit: "m" },
      { tex: "m", key: "yoyo_m", unit: "kg" },
      { tex: "v", key: "yoyo_v", unit: "m/s" },
    ],
  },
});
