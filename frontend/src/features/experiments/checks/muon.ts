import { exhibitChecks } from "../check-types";
import cases from "./muon.json";

export const CHECKS = exhibitChecks(cases, {
  twin: {
    tex: String.raw`\begin{gathered} \gamma = \frac{1}{\sqrt{1 - v^2/c^2}} = \frac{1}{0.6} \\ v = 0.8\,c \end{gathered}`,
    symbols: [
      { tex: String.raw`\gamma`, key: "muon_gamma" },
      { tex: "v", key: "muon_v", unit: "m/s" },
      { tex: "c", key: "muon_c", unit: "m/s" },
    ],
  },
  five: {
    tex: String.raw`\begin{gathered} \gamma = \frac{1}{\sqrt{1 - v^2/c^2}} \approx 5 \\ v = 0.98\,c \end{gathered}`,
    symbols: [
      { tex: String.raw`\gamma`, key: "muon_gamma" },
      { tex: "v", key: "muon_v", unit: "m/s" },
      { tex: "c", key: "muon_c", unit: "m/s" },
    ],
  },
  summit: {
    tex: String.raw`\begin{gathered} \gamma = \frac{1}{\sqrt{1 - v^2/c^2}} \approx 10.2 \\ v = 0.9952\,c \end{gathered}`,
    symbols: [
      { tex: String.raw`\gamma`, key: "muon_gamma" },
      { tex: "v", key: "muon_v", unit: "m/s" },
      { tex: "c", key: "muon_c", unit: "m/s" },
    ],
  },
  way: {
    tex: String.raw`\begin{aligned} h' &= \frac{h}{\gamma} \\ &= 1917\ \text{m} \cdot \sqrt{1 - 0.9952^2} \end{aligned}`,
    symbols: [
      { tex: "h'", key: "muon_hown", unit: "m" },
      { tex: "h", key: "muon_h", unit: "m" },
      { tex: String.raw`\gamma`, key: "muon_gamma" },
    ],
  },
  half: {
    tex: String.raw`\begin{aligned} P &= e^{-h/(v\tau)} = \tfrac12 \\ h &= \tau\,\ln 2 \cdot v \\ &= 2.197\ \mu\text{s} \cdot \ln 2 \cdot 0.9997\,c \end{aligned}`,
    symbols: [
      { tex: "P", key: "muon_share" },
      { tex: "h", key: "muon_h", unit: "m" },
      { tex: "v", key: "muon_v", unit: "m/s" },
      { tex: String.raw`\tau`, key: "muon_tau", unit: "s" },
      { tex: "c", key: "muon_c", unit: "m/s" },
    ],
  },
  ring: {
    tex: String.raw`\tau' = \gamma\,\tau = 29.33 \cdot 2.197\ \mu\text{s}`,
    symbols: [
      { tex: String.raw`\tau'`, key: "muon_life", unit: "s" },
      { tex: String.raw`\gamma`, key: "muon_gamma" },
      { tex: String.raw`\tau`, key: "muon_tau", unit: "s" },
    ],
  },
});
