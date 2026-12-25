import { exhibitChecks } from "../check-types";
import cases from "./footbridge.json";

export const CHECKS = exhibitChecks(cases, {
  beat: {
    tex: String.raw`\Omega_0 = \sqrt{\frac{K}{M}}`,
    symbols: [
      { tex: String.raw`\Omega_0`, key: "footbridge_Omega0", unit: "rad/s" },
      { tex: "K", key: "footbridge_K", unit: "kg/s²" },
      { tex: "M", key: "footbridge_M", unit: "kg" },
    ],
  },
  critical: {
    tex: String.raw`N_\text{c} = \frac{4\zeta}{\pi}\,\frac{K\,\sqrt{2\pi}\,\sigma}{G\,C}`,
    symbols: [
      { tex: String.raw`N_\text{c}`, key: "footbridge_Nc" },
      { tex: String.raw`\zeta`, key: "footbridge_zeta" },
      { tex: "K", key: "footbridge_K", unit: "kg/s²" },
      { tex: String.raw`\sigma`, key: "footbridge_sigma", unit: "rad/s" },
      { tex: "G", key: "footbridge_G", unit: "N" },
      { tex: "C", key: "footbridge_C", unit: "1/(m·s)" },
    ],
  },
  onset: {
    tex: String.raw`T \approx \frac{3200\ \text{s}}{N - N_\text{c}} = \frac{3200\ \text{s}}{164 - 148}`,
    symbols: [
      { tex: "T", key: "footbridge_T", unit: "s" },
      { tex: "N", key: "footbridge_N" },
      { tex: String.raw`N_\text{c}`, key: "footbridge_Nc" },
    ],
  },
  steady: {
    tex: String.raw`\begin{aligned} \frac{N_\text{c}}{N} &= e^{-s}\,\bigl(I_0(s) + I_1(s)\bigr) \\ A &= \frac{2\sigma\sqrt{s}}{C} \end{aligned}`,
    symbols: [
      { tex: String.raw`N_\text{c}`, key: "footbridge_Nc" },
      { tex: "N", key: "footbridge_N" },
      { tex: "s", key: "footbridge_s" },
      { tex: "I_0, I_1", key: "footbridge_I" },
      { tex: "A", key: "footbridge_A", unit: "m" },
      { tex: String.raw`\sigma`, key: "footbridge_sigma", unit: "rad/s" },
      { tex: "C", key: "footbridge_C", unit: "1/(m·s)" },
    ],
  },
  arup: {
    tex: String.raw`N_\text{L} = \frac{8\pi\,\zeta\,f\,M}{k}`,
    symbols: [
      { tex: String.raw`N_\text{L}`, key: "footbridge_NL" },
      { tex: String.raw`\zeta`, key: "footbridge_zeta" },
      { tex: "f", key: "footbridge_f", unit: "Hz" },
      { tex: "M", key: "footbridge_M", unit: "kg" },
      { tex: "k", key: "footbridge_k", unit: "N·s/m" },
    ],
  },
  swing: {
    tex: String.raw`a = \Omega_0^2\,A, \qquad A = 20\ \text{mm}`,
    symbols: [
      { tex: "a", key: "footbridge_a", unit: "m/s²" },
      { tex: String.raw`\Omega_0`, key: "footbridge_Omega0", unit: "rad/s" },
      { tex: "A", key: "footbridge_A", unit: "m" },
    ],
  },
});
