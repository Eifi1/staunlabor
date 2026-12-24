import { exhibitChecks } from "../check-types";
import cases from "./feel.json";

export const CHECKS = exhibitChecks(cases, {
  pooled_tap: {
    tex: String.raw`\bar I = \frac{n_F\,\bar I_F + n_M\,\bar I_M}{n_F + n_M}, \qquad n_F = 28,\ \bar I_F = 0.27\ \text{mA},\ n_M = 42,\ \bar I_M = 0.40\ \text{mA}`,
    symbols: [
      { tex: String.raw`\bar I`, key: "feel_Ibar", unit: "mA" },
      { tex: "n_F, n_M", key: "feel_n" },
      { tex: String.raw`\bar I_F, \bar I_M`, key: "feel_Igroups", unit: "mA" },
    ],
  },
  two_thirds: {
    tex: String.raw`\frac{\bar I_F}{\bar I_M} \approx \frac{2}{3}, \qquad \bar I_F = 0.27\ \text{mA},\ \bar I_M = 0.40\ \text{mA}`,
    symbols: [{ tex: String.raw`\bar I_F, \bar I_M`, key: "feel_Igroups", unit: "mA" }],
  },
  dry_first: {
    tex: String.raw`U = I\,(R_i + 2\,R_H), \qquad I = 0.20\ \text{mA},\ R_i = 300\ \Omega,\ R_H = 40\ \text{k}\Omega`,
    symbols: [
      { tex: "U", key: "feel_U", unit: "V" },
      { tex: "I", key: "feel_I", unit: "A" },
      { tex: "R_i", key: "feel_Ri", unit: "Ω" },
      { tex: "R_H", key: "feel_RH", unit: "Ω" },
    ],
  },
  wet_all: {
    tex: String.raw`U = I\,(R_i + 2\,R_H), \qquad I = 0.80\ \text{mA},\ R_i = 300\ \Omega,\ R_H = 15\ \text{k}\Omega`,
    symbols: [
      { tex: "U", key: "feel_U", unit: "V" },
      { tex: "I", key: "feel_I", unit: "A" },
      { tex: "R_i", key: "feel_Ri", unit: "Ω" },
      { tex: "R_H", key: "feel_RH", unit: "Ω" },
    ],
  },
  fingertips_25: {
    tex: String.raw`I = \frac{U}{Z}, \qquad U = 25\ \text{V},\ Z = 67.3\ \text{k}\Omega`,
    symbols: [
      { tex: "I", key: "feel_I", unit: "A" },
      { tex: "U", key: "feel_U", unit: "V" },
      { tex: "Z", key: "feel_Z", unit: "Ω" },
    ],
  },
  iec_wet: {
    tex: String.raw`U = I\,(R_i + 2\,R_H), \qquad I = 0.5\ \text{mA},\ R_i = 300\ \Omega,\ R_H = 4\ \text{k}\Omega`,
    symbols: [
      { tex: "U", key: "feel_U", unit: "V" },
      { tex: "I", key: "feel_I", unit: "A" },
      { tex: "R_i", key: "feel_Ri", unit: "Ω" },
      { tex: "R_H", key: "feel_RH", unit: "Ω" },
    ],
  },
});
