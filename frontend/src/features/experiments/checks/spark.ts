import { exhibitChecks } from "../check-types";
import cases from "./spark.json";

export const CHECKS = exhibitChecks(cases, {
  least: {
    tex: String.raw`V_B = \frac{B\,pd}{\ln(A\,pd) - \ln[\ln(1 + 1/\gamma_{se})]}, \qquad pd_{\min} = \frac{e\,\ln(1 + 1/\gamma_{se})}{A}`,
    symbols: [
      { tex: "V_B", key: "spark_VB", unit: "V" },
      { tex: "p", key: "spark_p", unit: "Pa" },
      { tex: "d", key: "spark_d", unit: "m" },
      { tex: "A", key: "spark_A", unit: "1/(Pa·m)" },
      { tex: "B", key: "spark_B", unit: "V/(Pa·m)" },
      { tex: String.raw`\gamma_{se}`, key: "spark_gamma" },
      { tex: "e", key: "spark_e" },
    ],
  },
  measured_least: {
    tex: String.raw`V_B(pd), \quad pd = 0.567\ \mathrm{torr\cdot cm}, \quad 1\ \mathrm{torr} = \tfrac{101325}{760}\ \mathrm{Pa}`,
    symbols: [
      { tex: "V_B", key: "spark_VB", unit: "V" },
      { tex: "pd", key: "spark_pd", unit: "Pa·m" },
      { tex: String.raw`\mathrm{torr}`, key: "spark_torr", unit: "Pa" },
    ],
  },
  paschen: {
    tex: String.raw`V = 16.65 \cdot 299.792458\ \mathrm{V}, \qquad P\,\delta = 7.5\ \mathrm{cmHg \cdot cm}`,
    symbols: [
      { tex: "V", key: "spark_V", unit: "V" },
      { tex: "P", key: "spark_P", unit: "cmHg" },
      { tex: String.raw`\delta`, key: "spark_delta", unit: "cm" },
    ],
  },
  centimetre: {
    tex: String.raw`V_B = \frac{B\,pd}{\ln(A\,pd) - \ln[\ln(1 + 1/\gamma_{se})]}, \qquad E = \frac{V_B}{d}`,
    symbols: [
      { tex: "V_B", key: "spark_VB", unit: "V" },
      { tex: "pd", key: "spark_pd", unit: "Pa·m" },
      { tex: "A", key: "spark_A", unit: "1/(Pa·m)" },
      { tex: "B", key: "spark_B", unit: "V/(Pa·m)" },
      { tex: String.raw`\gamma_{se}`, key: "spark_gamma" },
      { tex: "E", key: "spark_E", unit: "V/m" },
      { tex: "d", key: "spark_d", unit: "m" },
    ],
  },
  wall: {
    tex: String.raw`\ln(A\,pd) - \ln[\ln(1 + 1/\gamma)] = 0 \ \Rightarrow\ pd = \frac{\ln(1 + 1/\gamma)}{A}`,
    symbols: [
      { tex: "pd", key: "spark_pd", unit: "Pa·m" },
      { tex: "A", key: "spark_A", unit: "1/(Pa·m)" },
      { tex: String.raw`\gamma`, key: "spark_gamma" },
    ],
  },
  glow: {
    tex: String.raw`pd_{n+1} = \frac{V}{B}\Big(\ln(A\,pd_n) - \ln[\ln(1 + 1/\gamma)]\Big), \qquad pd_0 = \frac{V}{B}`,
    symbols: [
      { tex: "pd_n", key: "spark_pdn", unit: "Pa·m" },
      { tex: "V", key: "spark_Vs", unit: "V" },
      { tex: "A", key: "spark_A", unit: "1/(Pa·m)" },
      { tex: "B", key: "spark_B", unit: "V/(Pa·m)" },
      { tex: String.raw`\gamma`, key: "spark_gamma" },
    ],
  },
});
