import { exhibitChecks } from "../check-types";
import cases from "./piston.json";

export const CHECKS = exhibitChecks(cases, {
  engine: {
    tex: String.raw`T_2 = T_1\left(\frac{V_1}{V_2}\right)^{\gamma - 1}, \qquad T_1 = 300\ \text{K}, \quad \frac{V_1}{V_2} = 10, \quad \gamma = \frac{7}{5}`,
    symbols: [
      { tex: "T_2", key: "piston_T2", unit: "K" },
      { tex: "T_1", key: "piston_T1", unit: "K" },
      { tex: "V_1/V_2", key: "piston_V12" },
      { tex: String.raw`\gamma`, key: "piston_gamma" },
    ],
  },
  ucsb: {
    tex: String.raw`p_2 = p_1\left(\frac{V_1}{V_2}\right)^{\gamma}, \qquad p_1 = 1\ \text{atm}, \quad \frac{V_1}{V_2} = 15, \quad \gamma = 1.40`,
    symbols: [
      { tex: "p_2", key: "piston_p2", unit: "atm" },
      { tex: "p_1", key: "piston_p1", unit: "atm" },
      { tex: "V_1/V_2", key: "piston_V12" },
      { tex: String.raw`\gamma`, key: "piston_gamma" },
    ],
  },
  cotton: {
    tex: String.raw`\frac{V_0}{V} = \left(\frac{T_z}{T_0}\right)^{1/(\gamma - 1)}, \qquad T_z = 455\ ^\circ\text{F} = 508.15\ \text{K}, \quad T_0 = 293.15\ \text{K}`,
    symbols: [
      { tex: "V_0/V", key: "piston_r" },
      { tex: "T_z", key: "piston_Tz", unit: "K" },
      { tex: "T_0", key: "piston_T0", unit: "K" },
      { tex: String.raw`\gamma`, key: "piston_gamma" },
    ],
  },
  work: {
    tex: String.raw`-W = \alpha\,P_1 V_1\left(\left(\frac{V_2}{V_1}\right)^{1 - \gamma} - 1\right), \qquad \alpha = \frac{5}{2}, \quad V_1 = \pi\,(3.25\ \text{mm})^2 \cdot 10\ \text{cm}, \quad \frac{V_1}{V_2} = 25`,
    symbols: [
      { tex: "W", key: "piston_W", unit: "J" },
      { tex: String.raw`\alpha`, key: "piston_alpha" },
      { tex: "P_1", key: "piston_P1", unit: "Pa" },
      { tex: "V_1", key: "piston_V1", unit: "m³" },
      { tex: "V_1/V_2", key: "piston_V12" },
    ],
  },
  slow: {
    tex: String.raw`p_2 = p_1\,\frac{V_1}{V_2}, \qquad p_1 = 101\,325\ \text{Pa}, \quad \frac{V_1}{V_2} = 2`,
    symbols: [
      { tex: "p_2", key: "piston_p2_pa", unit: "Pa" },
      { tex: "p_1", key: "piston_p1_pa", unit: "Pa" },
      { tex: "V_1/V_2", key: "piston_V12" },
    ],
  },
});
