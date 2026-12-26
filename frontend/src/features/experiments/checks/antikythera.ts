import { exhibitChecks } from "../check-types";
import cases from "./antikythera.json";

const ROUNDS = { tex: "N", key: "antikythera_N" };

export const CHECKS = exhibitChecks(cases, {
  rounds: {
    tex: String.raw`N = 235 + 19 = 254`,
    symbols: [ROUNDS],
  },
  apogee: {
    tex: String.raw`n_P = \frac{64}{38}\cdot\frac{53}{96}\cdot\frac{27}{223}`,
    symbols: [{ tex: "n_P", key: "antikythera_nP", unit: "1/a" }],
  },
  swing: {
    tex: String.raw`\sin\delta_{\max} = \frac{1.1\ \text{mm}}{9.6\ \text{mm}}`,
    symbols: [{ tex: String.raw`\delta_{\max}`, key: "antikythera_deltamax", unit: "°" }],
  },
  saros: {
    tex: String.raw`u = \frac{4}{223}\cdot\frac{235}{19}\cdot 19`,
    symbols: [{ tex: "u", key: "antikythera_u" }],
  },
  signs: {
    tex: String.raw`Z = 38 + 28 - 15 = 51`,
    symbols: [{ tex: "Z", key: "antikythera_Z" }],
  },
  drift: {
    tex: String.raw`\Delta = 235\,T_S - 19\,Y`,
    symbols: [
      { tex: String.raw`\Delta`, key: "antikythera_Delta", unit: "d" },
      { tex: "T_S", key: "antikythera_TS", unit: "d" },
      { tex: "Y", key: "antikythera_Y", unit: "d" },
    ],
  },
});
