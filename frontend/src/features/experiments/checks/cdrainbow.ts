import { exhibitChecks } from "../check-types";
import cases from "./cdrainbow.json";

const D = { tex: "d", key: "cdrainbow_d", unit: "nm" };
const ALPHA = { tex: String.raw`\alpha`, key: "cdrainbow_alpha", unit: "°" };
const BETA = { tex: String.raw`\beta`, key: "cdrainbow_beta", unit: "°" };
const L = { tex: "L", key: "cdrainbow_L", unit: "m" };
const WAY = {
  tex: String.raw`\begin{gathered} m\,\lambda = d\,\left\lvert\frac{\Delta s}{\Delta x}\right\rvert \\ m = 1 \end{gathered}`,
  symbols: [
    { tex: "m", key: "cdrainbow_m" },
    { tex: String.raw`\lambda`, key: "cdrainbow_lambda", unit: "nm" },
    D,
    { tex: String.raw`\Delta s`, key: "cdrainbow_s", unit: "mm" },
    { tex: String.raw`\Delta x`, key: "cdrainbow_x", unit: "mm" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  length: {
    tex: "L = A/d",
    symbols: [L, { tex: "A", key: "cdrainbow_A", unit: "m²" }, { ...D, unit: "m" }],
  },
  playing: {
    tex: String.raw`L = v\,T`,
    symbols: [L, { tex: "v", key: "cdrainbow_v", unit: "m/s" }, { tex: "T", key: "cdrainbow_T", unit: "s" }],
  },
  colour: WAY,
  plastic: {
    tex: String.raw`\begin{gathered} \sin\alpha = n\sin\alpha' \\ \sin\beta' = \frac{\lambda}{n\,d} - \sin\alpha' \\ \sin\beta = n\sin\beta' \end{gathered}`,
    symbols: [
      ALPHA,
      BETA,
      { tex: "n", key: "cdrainbow_n" },
      { tex: String.raw`\alpha',\ \beta'`, key: "cdrainbow_inside", unit: "°" },
      { tex: String.raw`\lambda`, key: "cdrainbow_lambda", unit: "nm" },
      D,
    ],
  },
  dvd: WAY,
  bluray: WAY,
});
