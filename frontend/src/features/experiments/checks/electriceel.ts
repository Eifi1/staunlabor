import { exhibitChecks } from "../check-types";
import cases from "./electriceel.json";

const N = { tex: "n", key: "electriceel_n" };
const E = { tex: "e", key: "electriceel_e", unit: "V" };
const U0 = { tex: "U_0", key: "electriceel_U0", unit: "V" };
const RI = { tex: "R_i", key: "electriceel_Ri", unit: "Ω" };
const RC = { tex: "r", key: "electriceel_r", unit: "Ω" };
const RW = { tex: "R_w", key: "electriceel_Rw", unit: "Ω" };
const RO = { tex: "R_o", key: "electriceel_Ro", unit: "Ω" };
const RZ = { tex: "R_z", key: "electriceel_Rz", unit: "Ω" };
const IZ = { tex: "I_z", key: "electriceel_Iz", unit: "A" };
const RP = { tex: "R_p", key: "electriceel_Rp", unit: "Ω" };

const TARGET = String.raw`I_z &= \frac{U_0}{R_i + R_w + R_p}\,\frac{R_p}{R_z} \\ R_p &= \frac{R_o\,R_z}{R_o + R_z}`;

export const CHECKS = exhibitChecks(cases, {
  stack: {
    tex: String.raw`\begin{gathered} U_0 = n\,e \\ n = 4000, \quad e = 0.15\ \text{V} \end{gathered}`,
    symbols: [U0, N, E],
  },
  series: {
    tex: String.raw`R_i = 2\,r, \quad r = 906\ \Omega`,
    symbols: [RI, RC],
  },
  parallel: {
    tex: String.raw`R_i = \tfrac12\,r, \quad r = 906\ \Omega`,
    symbols: [RI, RC],
  },
  arm: {
    tex: String.raw`\begin{aligned} ${TARGET} \\ U_0 &= 198\ \text{V} \\ R_i &= 960\ \Omega, \quad R_w = 400\ \Omega \\ R_o &= 2400\ \Omega, \quad R_z = 2100\ \Omega \end{aligned}`,
    symbols: [IZ, RP, U0, RI, RW, RO, RZ],
  },
  large: {
    tex: String.raw`\begin{aligned} ${TARGET} \\ U_0 &= 500\ \text{V} \\ R_i &= 450\ \Omega, \quad R_w = 400\ \Omega \\ R_o &= 5000\ \Omega, \quad R_z = 1000\ \Omega \end{aligned}`,
    symbols: [IZ, RP, U0, RI, RW, RO, RZ],
  },
  matched: {
    tex: String.raw`\begin{gathered} P_{\max} = \frac{(U_0/2)^2}{R_w} \\ U_0 = 300\ \text{V}, \quad R_i = R_w = 400\ \Omega \end{gathered}`,
    symbols: [{ tex: String.raw`P_{\max}`, key: "electriceel_P", unit: "W" }, U0, RI, RW],
  },
});
