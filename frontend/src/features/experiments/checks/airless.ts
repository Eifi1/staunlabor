import { exhibitChecks } from "../check-types";
import cases from "./airless.json";

const JEANS_SYMBOLS = [
  { tex: String.raw`\lambda`, key: "airless_lambda" },
  { tex: String.raw`v_\mathrm{e}`, key: "airless_ve", unit: "m/s" },
  { tex: "m", key: "airless_m", unit: "kg" },
  { tex: "k", key: "airless_k", unit: "J/K" },
  { tex: "T", key: "airless_T", unit: "K" },
];

const JEANS = { tex: String.raw`\lambda = \frac{m\,v_\mathrm{e}^2}{2\,k\,T}`, symbols: JEANS_SYMBOLS };

export const CHECKS = exhibitChecks(cases, {
  ratio: {
    tex: String.raw`q = \frac{\sqrt{m_1}\,(1 + \lambda_1)\,e^{-\lambda_1}}{\sqrt{m_2}\,(1 + \lambda_2)\,e^{-\lambda_2}}`,
    symbols: [
      { tex: "q", key: "airless_q" },
      { tex: "m_1, m_2", key: "airless_m12", unit: "kg" },
      { tex: String.raw`\lambda_1, \lambda_2`, key: "airless_lambda12" },
    ],
  },
  rate: {
    tex: String.raw`\begin{aligned} Q &= 4\,\pi\,r^2\,n\,m\,w \\ w &= \frac{v_\mathrm{p}}{2\sqrt{\pi}}\,(1 + \lambda)\,e^{-\lambda} \end{aligned}`,
    symbols: [
      { tex: "Q", key: "airless_Q", unit: "kg/s" },
      { tex: "r", key: "airless_r", unit: "m" },
      { tex: "n", key: "airless_n", unit: "1/m³" },
      { tex: "m", key: "airless_m", unit: "kg" },
      { tex: "w", key: "airless_w", unit: "m/s" },
      { tex: String.raw`v_\mathrm{p}`, key: "airless_vp", unit: "m/s" },
      { tex: String.raw`\lambda`, key: "airless_lambda" },
    ],
  },
  hydrogen: {
    tex: String.raw`v_\mathrm{q} = \sqrt{\frac{3\,k\,T}{m}}`,
    symbols: [
      { tex: String.raw`v_\mathrm{q}`, key: "airless_vq", unit: "m/s" },
      { tex: "k", key: "airless_k", unit: "J/K" },
      { tex: "T", key: "airless_T", unit: "K" },
      { tex: "m", key: "airless_m", unit: "kg" },
    ],
  },
  mars: JEANS,
  titan: JEANS,
  share: {
    tex: String.raw`\begin{aligned} \frac{1}{N} &= \operatorname{erfc}\sqrt{\lambda} \\ &\quad + 2\sqrt{\tfrac{\lambda}{\pi}}\;e^{-\lambda} \end{aligned}`,
    symbols: [
      { tex: "N", key: "airless_N" },
      { tex: String.raw`\operatorname{erfc}`, key: "airless_erfc" },
      { tex: String.raw`\lambda`, key: "airless_lambda" },
    ],
  },
});
