import { exhibitChecks } from "../check-types";
import cases from "./transformer.json";

export const CHECKS = exhibitChecks(cases, {
  pole: {
    tex: String.raw`\frac{U_1}{U_2} = \frac{N_1}{N_2} = \frac{12\,000\ \text{V}}{240\ \text{V}} = 50`,
    symbols: [
      { tex: "U_1, U_2", key: "transformer_U12", unit: "V" },
      { tex: "N_1, N_2", key: "transformer_N12" },
    ],
  },
  currents: {
    tex: String.raw`\frac{I_1}{I_2} = \frac{N_2}{N_1} = \frac{1200}{600}`,
    symbols: [
      { tex: "I_1, I_2", key: "transformer_I12", unit: "A" },
      { tex: "N_1, N_2", key: "transformer_N12" },
    ],
  },
  seen: {
    tex: String.raw`P = \frac{U_1^2}{(N_1/N_2)^2\,R} = \frac{(6\ \text{V})^2}{250\ \Omega}`,
    symbols: [
      { tex: "P", key: "transformer_P", unit: "W" },
      { tex: "U_1", key: "transformer_U1", unit: "V" },
      { tex: "N_1, N_2", key: "transformer_N12" },
      { tex: "R", key: "transformer_R", unit: "Ω" },
    ],
  },
  emf: {
    tex: String.raw`\hat{\Phi} = \frac{U_1}{4.44\,f\,N_1} = \frac{6\ \text{V}}{4.44 \cdot 50\ \text{Hz} \cdot 600}`,
    symbols: [
      { tex: String.raw`\hat{\Phi}`, key: "transformer_Phi", unit: "Wb" },
      { tex: "U_1", key: "transformer_U1", unit: "V" },
      { tex: "f", key: "transformer_f", unit: "Hz" },
      { tex: "N_1", key: "transformer_N1" },
    ],
  },
  idle: {
    tex: String.raw`I_1 = \frac{U_1}{\sqrt{R_1^2 + (2\pi f L_1)^2}}, \quad L_1 = N_1^2\left(\frac{\mu_0\,A}{l/\mu_r + 2\,g} + \Lambda_s\right)`,
    symbols: [
      { tex: "I_1", key: "transformer_I1", unit: "A" },
      { tex: "U_1", key: "transformer_U1", unit: "V" },
      { tex: "R_1", key: "transformer_R1", unit: "Ω" },
      { tex: "f", key: "transformer_f", unit: "Hz" },
      { tex: "L_1", key: "transformer_L1", unit: "H" },
      { tex: "N_1", key: "transformer_N1" },
      { tex: String.raw`\mu_0`, key: "transformer_mu0", unit: "H/m" },
      { tex: "A", key: "transformer_A", unit: "m²" },
      { tex: "l", key: "transformer_l", unit: "m" },
      { tex: String.raw`\mu_r`, key: "transformer_mur" },
      { tex: "g", key: "transformer_g", unit: "m" },
      { tex: String.raw`\Lambda_s`, key: "transformer_Ls", unit: "H" },
    ],
  },
  flash: {
    tex: String.raw`\Delta i_1 = \frac{L_2\,u_1 + M\,u_2}{L_1 L_2 - M^2}\,\Delta t, \qquad \Delta i_2 = \frac{M\,u_1 + L_1\,u_2}{L_1 L_2 - M^2}\,\Delta t`,
    symbols: [
      { tex: "i_1, i_2", key: "transformer_i12", unit: "A" },
      { tex: "u_1, u_2", key: "transformer_u12", unit: "V" },
      { tex: "L_1, L_2", key: "transformer_L12", unit: "H" },
      { tex: "M", key: "transformer_M", unit: "H" },
      { tex: String.raw`\Delta t`, key: "transformer_dt", unit: "s" },
    ],
  },
});
