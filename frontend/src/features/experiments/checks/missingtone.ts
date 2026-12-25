import { exhibitChecks } from "../check-types";
import cases from "./missingtone.json";

export const CHECKS = exhibitChecks(cases, {
  telephone: {
    tex: String.raw`\begin{gathered} P = f_0 \\ f_0 = 150\ \text{Hz}, \quad n f_0 \ge 300\ \text{Hz} \end{gathered}`,
    symbols: [
      { tex: "P", key: "missingtone_P", unit: "Hz" },
      { tex: "f_0", key: "missingtone_f0", unit: "Hz" },
      { tex: "n", key: "missingtone_n" },
    ],
  },
  fifth: {
    tex: String.raw`P = \gcd(200,\ 300)\ \text{Hz}`,
    symbols: [
      { tex: "P", key: "missingtone_P", unit: "Hz" },
      { tex: String.raw`\gcd`, key: "missingtone_gcd" },
    ],
  },
  evens: {
    tex: String.raw`P = \gcd(200,\ 400,\ 600)\ \text{Hz}`,
    symbols: [
      { tex: "P", key: "missingtone_P", unit: "Hz" },
      { tex: String.raw`\gcd`, key: "missingtone_gcd" },
    ],
  },
  shifted: {
    tex: String.raw`\begin{aligned} P &= f_0 + \Delta P \\ f_0 &= 200\ \text{Hz}, \quad \Delta P \approx 20\ \text{Hz} \end{aligned}`,
    symbols: [
      { tex: "P", key: "missingtone_P", unit: "Hz" },
      { tex: "f_0", key: "missingtone_f0", unit: "Hz" },
      { tex: String.raw`\Delta P`, key: "missingtone_dP", unit: "Hz" },
    ],
  },
  slope: {
    tex: String.raw`\begin{aligned} P &= f_0 + \frac{\Delta}{k} \\ f_0 &= 200\ \text{Hz} \\ \Delta &= 40\ \text{Hz}, \quad k = 10 \end{aligned}`,
    symbols: [
      { tex: "P", key: "missingtone_P", unit: "Hz" },
      { tex: "f_0", key: "missingtone_f0", unit: "Hz" },
      { tex: String.raw`\Delta`, key: "missingtone_D", unit: "Hz" },
      { tex: "k", key: "missingtone_k" },
    ],
  },
  line: {
    tex: String.raw`\begin{gathered} w = 1 - \frac{\tau}{T} \\ \tau = 10\ \text{ms}, \quad T = 33\ \text{ms} \end{gathered}`,
    symbols: [
      { tex: "w", key: "missingtone_w" },
      { tex: String.raw`\tau`, key: "missingtone_tau", unit: "ms" },
      { tex: "T", key: "missingtone_T", unit: "ms" },
    ],
  },
});
