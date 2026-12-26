import { exhibitChecks } from "../check-types";
import cases from "./ignition.json";

export const CHECKS = exhibitChecks(cases, {
  turns: {
    tex: String.raw`\begin{aligned} L_2 &= n^2\,L \\ n &= 80, \quad L = 9.7\ \text{mH} \end{aligned}`,
    symbols: [
      { tex: "L_2", key: "ignition_L2", unit: "H" },
      { tex: "n", key: "ignition_n" },
      { tex: "L", key: "ignition_L", unit: "H" },
    ],
  },
  range: {
    tex: String.raw`\begin{aligned} U_2 &\approx n\,I\,\sqrt{\frac{L}{C}} \\ I &= 2.79\ \text{A}, \quad n = 80 \end{aligned}`,
    symbols: [
      { tex: "U_2", key: "ignition_U2", unit: "V" },
      { tex: "n", key: "ignition_n" },
      { tex: "I", key: "ignition_I", unit: "A" },
      { tex: "L", key: "ignition_L", unit: "H" },
      { tex: "C", key: "ignition_C", unit: "F" },
    ],
  },
  dwell: {
    tex: String.raw`\begin{aligned} I &= \frac{U}{R}\left(1 - e^{-R\,t/L}\right) \\ R &= 0.57\ \Omega, \quad t = 3.1\ \text{ms} \end{aligned}`,
    symbols: [
      { tex: "I", key: "ignition_I", unit: "A" },
      { tex: "U", key: "ignition_U", unit: "V" },
      { tex: "R", key: "ignition_R", unit: "Ω" },
      { tex: "t", key: "ignition_t", unit: "s" },
      { tex: "L", key: "ignition_L", unit: "H" },
    ],
  },
  ampere: {
    tex: String.raw`\begin{aligned} U_2 &= 24.3\ \text{kV}\cdot\frac{I}{5\ \text{A}} \\ I &= 7\ \text{A} \end{aligned}`,
    symbols: [
      { tex: "U_2", key: "ignition_U2", unit: "V" },
      { tex: "I", key: "ignition_I", unit: "A" },
    ],
  },
  energy: {
    tex: String.raw`\begin{aligned} U_2 &= n\,I\,\sqrt{\frac{L}{C}} \\ C &= 0.6808\ \text{µF} \end{aligned}`,
    symbols: [
      { tex: "U_2", key: "ignition_U2", unit: "V" },
      { tex: "n", key: "ignition_n" },
      { tex: "I", key: "ignition_I", unit: "A" },
      { tex: "L", key: "ignition_L", unit: "H" },
      { tex: "C", key: "ignition_C", unit: "F" },
    ],
  },
  slope: {
    tex: String.raw`\begin{aligned} U_2 &= 2\,n\,\frac{L\,I}{T} \\ T &= 10\ \text{ms} \end{aligned}`,
    symbols: [
      { tex: "U_2", key: "ignition_U2", unit: "V" },
      { tex: "n", key: "ignition_n" },
      { tex: "L", key: "ignition_L", unit: "H" },
      { tex: "I", key: "ignition_I", unit: "A" },
      { tex: "T", key: "ignition_T", unit: "s" },
    ],
  },
});
