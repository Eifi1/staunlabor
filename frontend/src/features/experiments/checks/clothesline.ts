import { exhibitChecks } from "../check-types";
import cases from "./clothesline.json";

export const CHECKS = exhibitChecks(cases, {
  tightrope: {
    tex: String.raw`T = \frac{m\,g}{2\,\sin\theta}`,
    symbols: [
      { tex: "T", key: "clothesline_T", unit: "N" },
      { tex: "m", key: "clothesline_m", unit: "kg" },
      { tex: "g", key: "clothesline_g", unit: "m/s²" },
      { tex: String.raw`\theta`, key: "clothesline_theta", unit: "°" },
    ],
  },
  slackline: {
    tex: String.raw`\frac{T}{F} = \frac{1}{2\,\sin\theta}`,
    symbols: [
      { tex: "T", key: "clothesline_T", unit: "N" },
      { tex: "F", key: "clothesline_F", unit: "N" },
      { tex: String.raw`\theta`, key: "clothesline_theta", unit: "°" },
    ],
  },
  fifty: {
    tex: String.raw`\frac{T}{F} = \frac{1}{4}\sqrt{\left(\frac{L}{s}\right)^2 + 4}`,
    symbols: [
      { tex: "T", key: "clothesline_T", unit: "N" },
      { tex: "F", key: "clothesline_F", unit: "N" },
      { tex: "L", key: "clothesline_L", unit: "m" },
      { tex: "s", key: "clothesline_s", unit: "m" },
    ],
  },
  eight: {
    tex: String.raw`\frac{s_8}{s_1} = \sqrt[3]{8}`,
    symbols: [
      { tex: "s_8", key: "clothesline_s8", unit: "m" },
      { tex: "s_1", key: "clothesline_s1", unit: "m" },
    ],
  },
  rest: {
    tex: String.raw`\begin{aligned} \ell &= \ell_0\left(1 + \frac{T}{K}\right) \\ s &= \tfrac{1}{2}\sqrt{\ell^2 - L^2} \\ F &= \frac{4\,T\,s}{\ell} \end{aligned}`,
    symbols: [
      { tex: String.raw`\ell`, key: "clothesline_l", unit: "m" },
      { tex: String.raw`\ell_0`, key: "clothesline_l0", unit: "m" },
      { tex: "T", key: "clothesline_T", unit: "N" },
      { tex: "K", key: "clothesline_K", unit: "N" },
      { tex: "s", key: "clothesline_s", unit: "m" },
      { tex: "L", key: "clothesline_L", unit: "m" },
      { tex: "F", key: "clothesline_F", unit: "N" },
    ],
  },
  bare: {
    tex: String.raw`s = \frac{\mu\,g\,L^2}{8\,T}`,
    symbols: [
      { tex: "s", key: "clothesline_s", unit: "m" },
      { tex: String.raw`\mu`, key: "clothesline_mu", unit: "kg/m" },
      { tex: "g", key: "clothesline_g", unit: "m/s²" },
      { tex: "L", key: "clothesline_L", unit: "m" },
      { tex: "T", key: "clothesline_T", unit: "N" },
    ],
  },
});
