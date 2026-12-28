import { exhibitChecks } from "../check-types";
import cases from "./drone.json";

const g = { tex: "g", key: "drone_g", unit: "m/s²" };
const m = { tex: "m", key: "drone_m", unit: "kg" };
const kf = { tex: "K_f", key: "drone_Kf", unit: "N·s²" };
const s = { tex: "s", key: "drone_s", unit: "m" };
const t = { tex: "t", key: "drone_t", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  hover: {
    tex: String.raw`n = \frac{60}{2\pi}\,\sqrt{\frac{m\,g}{4\,K_f}}`,
    symbols: [{ tex: "n", key: "drone_n", unit: "1/min" }, m, g, kf],
  },
  flight: {
    tex: String.raw`s = g\,\tan\theta \cdot t^2`,
    symbols: [s, g, { tex: String.raw`\theta`, key: "drone_theta", unit: "°" }, t],
  },
  climb: {
    tex: String.raw`s = a\,t^2`,
    symbols: [s, { tex: "a", key: "drone_a", unit: "m/s²" }, t],
  },
  turn: {
    tex: String.raw`\psi = r \cdot 2t`,
    symbols: [{ tex: String.raw`\psi`, key: "drone_psi", unit: "°" }, { tex: "r", key: "drone_r", unit: "°/s" }, t],
  },
  edge: {
    tex: String.raw`K_D = K_P\,\tau \;\Rightarrow\; \frac{A_2}{A_1} = 1`,
    symbols: [
      { tex: "K_D", key: "drone_KD", unit: "1/s" },
      { tex: "K_P", key: "drone_KP", unit: "1/s²" },
      { tex: String.raw`\tau`, key: "drone_tau", unit: "s" },
      { tex: "A_1", key: "drone_A1", unit: "°" },
      { tex: "A_2", key: "drone_A2", unit: "°" },
    ],
  },
  spin: {
    tex: String.raw`\alpha = \frac{m\,g}{I_z} \cdot \frac{K_m}{K_f}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "drone_alpha", unit: "rad/s²" },
      m,
      g,
      { tex: "I_z", key: "drone_Iz", unit: "kg·m²" },
      { tex: "K_m", key: "drone_Km", unit: "N·m·s²" },
      kf,
    ],
  },
});
