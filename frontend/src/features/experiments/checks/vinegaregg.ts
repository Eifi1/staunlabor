import { exhibitChecks } from "../check-types";
import cases from "./vinegaregg.json";

const m = { tex: "m", key: "vinegaregg_m", unit: "g" };
const chalk = { tex: "M_K", key: "vinegaregg_MK", unit: "g/mol" };
const acid = { tex: "M_S", key: "vinegaregg_MS", unit: "g/mol" };
const beta = { tex: String.raw`\beta`, key: "vinegaregg_beta", unit: "g/mL" };
const n = { tex: "n", key: "vinegaregg_n", unit: "mol" };
const n0 = { tex: "n_0", key: "vinegaregg_n0", unit: "mol" };
const a = { tex: "a", key: "vinegaregg_a", unit: "1/h" };

export const CHECKS = exhibitChecks(cases, {
  calcium: {
    tex: String.raw`m_{\mathrm{Ca}} = m\,\frac{M_{\mathrm{Ca}}}{M_K}`,
    symbols: [
      { tex: String.raw`m_{\mathrm{Ca}}`, key: "vinegaregg_mCa", unit: "g" },
      m,
      { tex: String.raw`M_{\mathrm{Ca}}`, key: "vinegaregg_MCa", unit: "g/mol" },
      chalk,
    ],
  },
  litre: {
    tex: String.raw`m = \frac{\beta\,V}{2\,M_S}\,M_K`,
    symbols: [{ ...m, key: "vinegaregg_mtakes" }, beta, { tex: "V", key: "vinegaregg_V", unit: "mL" }, acid, chalk],
  },
  need: {
    tex: String.raw`V_{\min} = \frac{2\,m}{M_K} \cdot \frac{M_S}{\beta}`,
    symbols: [{ tex: String.raw`V_{\min}`, key: "vinegaregg_Vmin", unit: "mL" }, m, chalk, acid, beta],
  },
  gas: {
    tex: String.raw`V_G = \frac{m}{M_K} \cdot \frac{R\,T}{p}`,
    symbols: [
      { tex: "V_G", key: "vinegaregg_VG", unit: "L" },
      m,
      chalk,
      { tex: "R", key: "vinegaregg_R", unit: "J/(mol·K)" },
      { tex: "T", key: "vinegaregg_T", unit: "K" },
      { tex: "p", key: "vinegaregg_p", unit: "kPa" },
    ],
  },
  day: {
    tex: String.raw`\frac{dn}{dt} = -a\,n`,
    symbols: [n, { tex: "t", key: "vinegaregg_t", unit: "h" }, a],
  },
  changed: {
    tex: String.raw`\begin{gathered} t = 24\,\mathrm{h} + \frac{1}{a}\ln\frac{n_0}{n_0 - 2\,r} \end{gathered}`,
    symbols: [{ tex: "t", key: "vinegaregg_tdone", unit: "h" }, a, n0, { tex: "r", key: "vinegaregg_r", unit: "mol" }],
  },
});
