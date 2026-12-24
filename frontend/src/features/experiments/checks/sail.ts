import { exhibitChecks } from "../check-types";
import cases from "./sail.json";

export const CHECKS = exhibitChecks(cases, {
  fourteen: {
    tex: String.raw`W_A = \sqrt{W^2 + V^2 + 2\,W V \cos\gamma} = \sqrt{10^2 + 10^2}, \qquad \gamma = 90^\circ`,
    symbols: [
      { tex: "W_A", key: "sail_WA", unit: "kn" },
      { tex: "W", key: "sail_W", unit: "kn" },
      { tex: "V", key: "sail_V", unit: "kn" },
      { tex: String.raw`\gamma`, key: "sail_gamma", unit: "°" },
    ],
  },
  theorem: {
    tex: String.raw`\beta = \arctan\frac{D}{L} + \arctan\frac{F_V}{F_S}`,
    symbols: [
      { tex: String.raw`\beta`, key: "sail_beta", unit: "°" },
      { tex: "D", key: "sail_D", unit: "N" },
      { tex: "L", key: "sail_L", unit: "N" },
      { tex: "F_V", key: "sail_FV", unit: "N" },
      { tex: "F_S", key: "sail_FS", unit: "N" },
    ],
  },
  windward: {
    tex: String.raw`V_W = V \cos\gamma`,
    symbols: [
      { tex: "V_W", key: "sail_VW", unit: "kn" },
      { tex: "V", key: "sail_V", unit: "kn" },
      { tex: String.raw`\gamma`, key: "sail_gamma", unit: "°" },
    ],
  },
  across: {
    tex: String.raw`F_V(V) = R(V, F_S), \qquad \gamma = 90^\circ`,
    symbols: [
      { tex: "F_V", key: "sail_FV", unit: "N" },
      { tex: "R", key: "sail_R", unit: "N" },
      { tex: "V", key: "sail_V", unit: "kn" },
      { tex: "F_S", key: "sail_FS", unit: "N" },
      { tex: String.raw`\gamma`, key: "sail_gamma", unit: "°" },
    ],
  },
  ice: {
    tex: String.raw`\frac{V}{W} = \frac{40}{10}`,
    symbols: [
      { tex: "V", key: "sail_V", unit: "mph" },
      { tex: "W", key: "sail_W", unit: "mph" },
    ],
  },
  rule: {
    tex: String.raw`\gamma^* = 45^\circ + \frac{\beta}{2}`,
    symbols: [
      { tex: String.raw`\gamma^*`, key: "sail_gammaBest", unit: "°" },
      { tex: String.raw`\beta`, key: "sail_beta", unit: "°" },
    ],
  },
});
