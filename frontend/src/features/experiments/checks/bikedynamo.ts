import { exhibitChecks } from "../check-types";
import cases from "./bikedynamo.json";

const U_K = { tex: "k", key: "bikedynamo_k", unit: "V·s" };
const OMEGA = { tex: String.raw`\omega`, key: "bikedynamo_omega", unit: "rad/s" };
const COIL = { tex: "L", key: "bikedynamo_L", unit: "H" };
const IRON = { tex: String.raw`R_\text{Fe}`, key: "bikedynamo_RFe", unit: "Ω" };
const COPPER = { tex: "R_i", key: "bikedynamo_Ri", unit: "Ω" };
const LOAD = { tex: "R_L", key: "bikedynamo_RL", unit: "Ω" };
const ALL = { tex: "R", key: "bikedynamo_R", unit: "Ω" };
const LAMP_V = { tex: "U_L", key: "bikedynamo_UL", unit: "V" };
const LAMP_A = { tex: "I_L", key: "bikedynamo_IL", unit: "A" };

export const CHECKS = exhibitChecks(cases, {
  open: {
    tex: String.raw`\begin{aligned} U_0 &= \frac{k\,\omega}{\sqrt{1 + (\omega L/R_\text{Fe})^2}} \\[4pt] \omega &= 2\pi \cdot 91.7\ \text{Hz} \end{aligned}`,
    symbols: [{ tex: "U_0", key: "bikedynamo_U0", unit: "V" }, U_K, OMEGA, COIL, IRON],
  },
  short: {
    tex: String.raw`\begin{gathered} I_L = \frac{k\,\omega}{\sqrt{R^2 + \omega^2L^2}}\,\frac{R_\text{Fe}}{R_\text{Fe} + R_i} \\[4pt] R = \frac{R_\text{Fe}\,R_i}{R_\text{Fe} + R_i} \end{gathered}`,
    symbols: [LAMP_A, U_K, OMEGA, COIL, ALL, IRON, COPPER],
  },
  headlamp: {
    tex: String.raw`\begin{gathered} U_L = R_L\,I_L \\ R_L = 24.67\ \Omega, \quad I_L = 0.408\ \text{A} \end{gathered}`,
    symbols: [LAMP_V, LOAD, LAMP_A],
  },
  rear: {
    tex: String.raw`\begin{gathered} U_L = R_L\,I_L \\ R_L = 60\ \Omega, \quad v = 15\ \text{km/h} \end{gathered}`,
    symbols: [LAMP_V, LOAD, LAMP_A, { tex: "v", key: "bikedynamo_v", unit: "km/h" }],
  },
  half: {
    tex: String.raw`\begin{aligned} U_L &= \frac{U_\infty}{\sqrt{2}} \\[4pt] U_\infty &= \frac{k}{L}\,\frac{R_\text{Fe}\,R_L}{R_\text{Fe} + R_i + R_L} \end{aligned}`,
    symbols: [LAMP_V, { tex: String.raw`U_\infty`, key: "bikedynamo_Uinf", unit: "V" }, U_K, COIL, IRON, COPPER, LOAD],
  },
  heat: {
    tex: String.raw`P = \frac{(k\,\omega)^2 R}{R^2 + \omega^2 L^2}`,
    symbols: [{ tex: "P", key: "bikedynamo_P", unit: "W" }, U_K, OMEGA, COIL, ALL],
  },
});
