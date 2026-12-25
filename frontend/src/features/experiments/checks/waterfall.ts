import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./waterfall.json";

const WATERFALL_LASTS: CheckSymbol[] = [
  { tex: "D", key: "waterfall_D", unit: "s" },
  { tex: String.raw`\tau`, key: "waterfall_tau", unit: "s" },
  { tex: "T", key: "waterfall_T", unit: "s" },
  { tex: "s", key: "waterfall_s" },
];

export const CHECKS = exhibitChecks(cases, {
  twenty: {
    tex: String.raw`\begin{gathered} D = \tau \ln \frac{1 - e^{-T/\tau}}{s}, \\[0.4em] T = 20\ \mathrm{s} \end{gathered}`,
    symbols: WATERFALL_LASTS,
  },
  two_minutes: {
    tex: String.raw`\begin{gathered} D = \tau \ln \frac{1 - e^{-T/\tau}}{s}, \\[0.4em] T = 120\ \mathrm{s} \end{gathered}`,
    symbols: WATERFALL_LASTS,
  },
  thirty: {
    tex: String.raw`\begin{gathered} D = \tau \ln \frac{1 - e^{-T/\tau}}{s}, \\[0.4em] T = 30\ \mathrm{s} \end{gathered}`,
    symbols: WATERFALL_LASTS,
  },
  undone: {
    tex: String.raw`\begin{gathered} B_0 = \left(1 - e^{-T/\tau}\right) e^{-U/\tau} \\ {} - \left(1 - e^{-U/\tau}\right) \\ |B_0| = 0.11 < s \;\Rightarrow\; D = 0 \end{gathered}`,
    symbols: [{ tex: "B_0", key: "waterfall_B0" }, { tex: "U", key: "waterfall_U", unit: "s" }, ...WATERFALL_LASTS],
  },
  constant: {
    tex: String.raw`\begin{gathered} a = 1 - e^{-T/\tau} \\[0.4em] = 1 - \frac{1}{e} = 63.2\,\%, \\[0.4em] T = \tau \end{gathered}`,
    symbols: [
      { tex: "a", key: "waterfall_a" },
      { tex: "T", key: "waterfall_T", unit: "s" },
      { tex: String.raw`\tau`, key: "waterfall_tau", unit: "s" },
    ],
  },
  shortest: {
    tex: String.raw`T_{\min} = -\tau \ln (1 - s) = 4.3\ \mathrm{s}`,
    symbols: [
      { tex: String.raw`T_{\min}`, key: "waterfall_Tmin", unit: "s" },
      { tex: String.raw`\tau`, key: "waterfall_tau", unit: "s" },
      { tex: "s", key: "waterfall_s" },
    ],
  },
});
