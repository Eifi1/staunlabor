import { exhibitChecks } from "../check-types";
import cases from "./sunspots.json";

export const CHECKS = exhibitChecks(cases, {
  equator: {
    tex: String.raw`\omega = A - B\,\sin^2\varphi`,
    symbols: [
      { tex: String.raw`\omega`, key: "sunspots_omega", unit: "°/d" },
      { tex: "A", key: "sunspots_A", unit: "°/d" },
      { tex: "B", key: "sunspots_B", unit: "°/d" },
      { tex: String.raw`\varphi`, key: "sunspots_phi", unit: "°" },
    ],
  },
  thirty: {
    tex: String.raw`\omega = A - B\,\sin^2\varphi`,
    symbols: [
      { tex: String.raw`\omega`, key: "sunspots_omega", unit: "°/d" },
      { tex: "A", key: "sunspots_A", unit: "°/d" },
      { tex: "B", key: "sunspots_B", unit: "°/d" },
      { tex: String.raw`\varphi`, key: "sunspots_phi", unit: "°" },
    ],
  },
  carrington: {
    tex: String.raw`\frac{1}{T} = \frac{1}{T_\star} - \frac{1}{T_\text{E}}`,
    symbols: [
      { tex: "T", key: "sunspots_T", unit: "d" },
      { tex: String.raw`T_\star`, key: "sunspots_Tstar", unit: "d" },
      { tex: String.raw`T_\text{E}`, key: "sunspots_TE", unit: "d" },
    ],
  },
  winding: {
    tex: String.raw`N = \frac{B\,\sin^2\varphi\;t}{360°}`,
    symbols: [
      { tex: "N", key: "sunspots_N" },
      { tex: "B", key: "sunspots_B", unit: "°/d" },
      { tex: String.raw`\varphi`, key: "sunspots_phi", unit: "°" },
      { tex: "t", key: "sunspots_t", unit: "d" },
    ],
  },
  lapped: {
    tex: String.raw`t_\text{lap} = \frac{T_0\,T_{30}}{T_{30} - T_0}`,
    symbols: [
      { tex: String.raw`t_\text{lap}`, key: "sunspots_tlap", unit: "d" },
      { tex: "T_0", key: "sunspots_T0", unit: "d" },
      { tex: "T_{30}", key: "sunspots_T30", unit: "d" },
    ],
  },
  step: {
    tex: String.raw`\frac{x}{R} = 2\,\sin\frac{\alpha}{2}\,\cos\frac{\alpha}{2}`,
    symbols: [
      { tex: "x", key: "sunspots_x" },
      { tex: "R", key: "sunspots_R" },
      { tex: String.raw`\alpha`, key: "sunspots_alpha", unit: "°" },
    ],
  },
});
