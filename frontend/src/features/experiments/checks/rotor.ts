import { exhibitChecks } from "../check-types";
import cases from "./rotor.json";

export const CHECKS = exhibitChecks(cases, {
  field: {
    tex: String.raw`|\vec B| = \tfrac{3}{2}\,\hat B`,
    symbols: [
      { tex: String.raw`\vec B`, key: "rotor_B", unit: "T" },
      { tex: String.raw`\hat B`, key: "rotor_Bhat", unit: "T" },
    ],
  },
  rated: {
    tex: String.raw`\begin{gathered} s = s_k\Big(\tfrac{M_k}{M_N} - \sqrt{\big(\tfrac{M_k}{M_N}\big)^2 - 1}\,\Big) \\[0.4em] = 0.124\,\big(2 - \sqrt{3}\big) \end{gathered}`,
    symbols: [
      { tex: "s", key: "rotor_s" },
      { tex: "s_k", key: "rotor_sk" },
      { tex: "M_k", key: "rotor_Mk", unit: "Nm" },
      { tex: "M_N", key: "rotor_MN", unit: "Nm" },
    ],
  },
  start: {
    tex: String.raw`\begin{gathered} M_A = \frac{2\,M_k}{\frac{1}{s_k} + s_k} \\[0.4em] = \frac{2 \cdot 131.8}{8.065 + 0.124} \end{gathered}`,
    symbols: [
      { tex: "M_A", key: "rotor_MA", unit: "Nm" },
      { tex: "M_k", key: "rotor_Mk", unit: "Nm" },
      { tex: "s_k", key: "rotor_sk" },
    ],
  },
  curve: {
    tex: String.raw`M = \frac{2\,M_k}{\frac{s}{s_k} + \frac{s_k}{s}} = \frac{2 \cdot 182.6}{2 + 0.5}`,
    symbols: [
      { tex: "M", key: "rotor_M", unit: "Nm" },
      { tex: "M_k", key: "rotor_Mk", unit: "Nm" },
      { tex: "s", key: "rotor_s" },
      { tex: "s_k", key: "rotor_sk" },
    ],
  },
  one: {
    tex: String.raw`M = \frac{M_k}{9}\left(1 - \frac{2}{\frac{2 - s_k}{s_k} + \frac{s_k}{2 - s_k}}\right)`,
    symbols: [
      { tex: "M", key: "rotor_M", unit: "Nm" },
      { tex: "M_k", key: "rotor_Mk", unit: "Nm" },
      { tex: "s_k", key: "rotor_sk" },
    ],
  },
  run_up: {
    tex: String.raw`t = \frac{J\,\omega_0}{2\,M_k}\left(\frac{1 - s_1^2}{2\,s_k} + s_k \ln\frac{1}{s_1}\right)`,
    symbols: [
      { tex: "t", key: "rotor_t", unit: "s" },
      { tex: "J", key: "rotor_J", unit: "kg·m²" },
      { tex: String.raw`\omega_0`, key: "rotor_omega0", unit: "rad/s" },
      { tex: "M_k", key: "rotor_Mk", unit: "Nm" },
      { tex: "s_k", key: "rotor_sk" },
      { tex: "s_1", key: "rotor_s1" },
    ],
  },
});
