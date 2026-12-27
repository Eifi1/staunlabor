import { exhibitChecks } from "../check-types";
import cases from "./squid.json";

export const CHECKS = exhibitChecks(cases, {
  quantum: {
    tex: String.raw`\begin{aligned} B_1 &= \frac{\Phi_0}{A}, \quad A = 1\ \text{mm}^2 \\ \Phi_0 &= 2.067833848 \cdot 10^{-15}\ \text{Wb} \end{aligned}`,
    symbols: [
      { tex: "B_1", key: "squid_B1", unit: "T" },
      { tex: String.raw`\Phi_0`, key: "squid_Phi0", unit: "Wb" },
      { tex: "A", key: "squid_A", unit: "m²" },
    ],
  },
  quarter: {
    tex: String.raw`\begin{aligned} I_c &= 2\,I_0\,\left|\cos\frac{\pi\,\Phi}{\Phi_0}\right| \\ I_0 &= 10\ \text{µA}, \quad \Phi = \tfrac14\,\Phi_0 \end{aligned}`,
    symbols: [
      { tex: "I_c", key: "squid_Ic", unit: "A" },
      { tex: "I_0", key: "squid_I0", unit: "A" },
      { tex: String.raw`\Phi`, key: "squid_Phi", unit: "Wb" },
      { tex: String.raw`\Phi_0`, key: "squid_Phi0", unit: "Wb" },
    ],
  },
  swing: {
    tex: String.raw`\begin{aligned} \Delta V &= I_0\,R \\ I_0 &= 10\ \text{µA}, \quad R = 3\ \Omega \end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta V`, key: "squid_dV", unit: "V" },
      { tex: "I_0", key: "squid_I0", unit: "A" },
      { tex: "R", key: "squid_R", unit: "Ω" },
    ],
  },
  frequency: {
    tex: String.raw`\begin{aligned} f &= K_J\,V, \quad V = 30\ \text{µV} \\ K_J &= 483\,597.848\ \text{GHz/V} \end{aligned}`,
    symbols: [
      { tex: "f", key: "squid_f", unit: "Hz" },
      { tex: "K_J", key: "squid_KJ", unit: "Hz/V" },
      { tex: "V", key: "squid_V", unit: "V" },
    ],
  },
  millionth: {
    tex: String.raw`\begin{aligned} \Delta V &= I_0 R\,\Big(\sin\frac{\pi B_2 A}{\Phi_0} \\ &\quad - \sin\frac{\pi B_1 A}{\Phi_0}\Big) \\ B_1 &= 0.50\ \text{nT} \\ B_2 &= 0.55\ \text{nT} \end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta V`, key: "squid_dV", unit: "V" },
      { tex: "I_0", key: "squid_I0", unit: "A" },
      { tex: "R", key: "squid_R", unit: "Ω" },
      { tex: "B_1", key: "squid_before", unit: "T" },
      { tex: "B_2", key: "squid_after", unit: "T" },
      { tex: "A", key: "squid_A", unit: "m²" },
      { tex: String.raw`\Phi_0`, key: "squid_Phi0", unit: "Wb" },
    ],
  },
  circling: {
    tex: String.raw`\begin{aligned} J &= \tfrac12\,I_0\,(\sin\varphi_l - \sin\varphi_r) \\ \varphi_l &= 90^\circ, \quad \varphi_r = 0^\circ \end{aligned}`,
    symbols: [
      { tex: "J", key: "squid_J", unit: "A" },
      { tex: "I_0", key: "squid_I0", unit: "A" },
      { tex: String.raw`\varphi_l`, key: "squid_phil", unit: "rad" },
      { tex: String.raw`\varphi_r`, key: "squid_phir", unit: "rad" },
    ],
  },
});
