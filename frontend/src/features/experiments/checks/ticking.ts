import { exhibitChecks } from "../check-types";
import cases from "./ticking.json";

export const CHECKS = exhibitChecks(cases, {
  dark: {
    tex: String.raw`\begin{aligned} T_\mathrm{d} &= R\,C\,\ln\frac{V_\mathrm{s} - V_1}{V_\mathrm{s} - V_2} \\ &= 0.75\ \mathrm{s}\cdot\ln 2 \end{aligned}`,
    symbols: [
      { tex: String.raw`T_\mathrm{d}`, key: "ticking_Td", unit: "s" },
      { tex: "R", key: "ticking_R", unit: "Ω" },
      { tex: "C", key: "ticking_C", unit: "F" },
      { tex: String.raw`V_\mathrm{s}`, key: "ticking_Vs", unit: "V" },
      { tex: "V_1", key: "ticking_lo", unit: "V" },
      { tex: "V_2", key: "ticking_hi", unit: "V" },
    ],
  },
  period: {
    tex: String.raw`\begin{aligned} T = {}&\tau_\mathrm{d}\,\ln\frac{V_\mathrm{s} - V_1}{V_\mathrm{s} - V_2} \\ &+ \tau_\mathrm{h}\,\ln\frac{V_2 - g_\mathrm{h}}{V_1 - g_\mathrm{h}} \end{aligned}`,
    symbols: [
      { tex: "T", key: "ticking_T", unit: "s" },
      { tex: String.raw`\tau_\mathrm{d}`, key: "ticking_taud", unit: "s" },
      { tex: String.raw`\tau_\mathrm{h}`, key: "ticking_taul", unit: "s" },
      { tex: String.raw`V_\mathrm{s}`, key: "ticking_Vs", unit: "V" },
      { tex: "V_1", key: "ticking_lo", unit: "V" },
      { tex: "V_2", key: "ticking_hi", unit: "V" },
      { tex: String.raw`g_\mathrm{h}`, key: "ticking_gl", unit: "V" },
    ],
  },
  stuck: {
    tex: String.raw`\begin{gathered} V_\mathrm{s}\,\frac{r}{R + r} = V_1 \\ \Rightarrow\ R = r\,\frac{V_\mathrm{s} - V_1}{V_1} \end{gathered}`,
    symbols: [
      { tex: "R", key: "ticking_R", unit: "Ω" },
      { tex: "r", key: "ticking_r", unit: "Ω" },
      { tex: String.raw`V_\mathrm{s}`, key: "ticking_Vs", unit: "V" },
      { tex: "V_1", key: "ticking_lo", unit: "V" },
    ],
  },
  led: {
    tex: String.raw`\frac{60\ \mathrm{s}}{90} < T \ \Rightarrow\ n = 90`,
    symbols: [
      { tex: "T", key: "ticking_T", unit: "s" },
      { tex: "n", key: "ticking_n", unit: "1/min" },
    ],
  },
  jerky: {
    tex: String.raw`T(\mu = 10) = 19.07837`,
    symbols: [
      { tex: "T", key: "ticking_T" },
      { tex: String.raw`\mu`, key: "ticking_mu" },
    ],
  },
  round: {
    tex: String.raw`\begin{gathered} T = \frac{2\pi}{1 - \frac{\mu^2}{16} + \frac{17\,\mu^4}{3072}} \\ \mu = 0.5 \end{gathered}`,
    symbols: [
      { tex: "T", key: "ticking_T" },
      { tex: String.raw`\mu`, key: "ticking_mu" },
    ],
  },
});
