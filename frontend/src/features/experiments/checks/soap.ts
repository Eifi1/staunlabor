import { exhibitChecks } from "../check-types";
import cases from "./soap.json";

export const CHECKS = exhibitChecks(cases, {
  eleven: {
    tex: String.raw`\begin{gathered} \log_{10} \frac{c_\mathrm{K}}{1\ \mathrm{mmol/L}} \\ {} = 4.521 - 0.3007 \cdot 11 \\ c_\mathrm{K} = 16.3\ \mathrm{mmol/L} \end{gathered}`,
    symbols: [{ tex: String.raw`c_\mathrm{K}`, key: "soap_cmc", unit: "mmol/L" }],
  },
  sds: {
    tex: String.raw`\begin{gathered} \log_{10} \frac{c_\mathrm{K}}{1\ \mathrm{mmol/L}} \\ {} = 4.521 - 0.3007 \cdot 12 \\ c_\mathrm{K} = 8.18\ \mathrm{mmol/L} \end{gathered}`,
    symbols: [{ tex: String.raw`c_\mathrm{K}`, key: "soap_cmc", unit: "mmol/L" }],
  },
  singles: {
    tex: String.raw`\begin{gathered} s = \left( \frac{C - s}{n K} \right)^{1/n} \\ {} = 9.08\ \mathrm{mmol/L} \end{gathered}`,
    symbols: [
      { tex: "s", key: "soap_s", unit: "mmol/L" },
      { tex: "C", key: "soap_C", unit: "mmol/L" },
      { tex: "n", key: "soap_n" },
      { tex: "K", key: "soap_K", unit: "(mmol/L)¹⁻ⁿ" },
    ],
  },
  ball: {
    tex: String.raw`n = 62`,
    symbols: [{ tex: "n", key: "soap_nm" }],
  },
  grease: {
    tex: String.raw`G = 0.67\ \mathrm{g/L}`,
    symbols: [{ tex: "G", key: "soap_G", unit: "g/L" }],
  },
  price: {
    tex: String.raw`\frac{m_\mathrm{S}}{m_\mathrm{F}} = \frac{56}{2} \cdot \frac{288.38}{226.448} = 35.7`,
    symbols: [
      { tex: String.raw`m_\mathrm{S}`, key: "soap_mS", unit: "g" },
      { tex: String.raw`m_\mathrm{F}`, key: "soap_mF", unit: "g" },
    ],
  },
});
