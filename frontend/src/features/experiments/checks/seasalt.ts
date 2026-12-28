import { exhibitChecks } from "../check-types";
import cases from "./seasalt.json";

const c = { tex: "c", key: "seasalt_c", unit: "mol/L" };
const V = { tex: "V", key: "seasalt_V", unit: "L" };
const F = { tex: "F", key: "seasalt_F", unit: "mol/a" };
const m = { tex: "m", key: "seasalt_m", unit: "g/mol" };
const tau = { tex: String.raw`\tau`, key: "seasalt_tau", unit: "a" };
const t = { tex: "t", key: "seasalt_t", unit: "a" };
const T = { tex: "T", key: "seasalt_T", unit: "a" };

const STAYS = String.raw`\tau = \frac{c\,V}{F}`;

export const CHECKS = exhibitChecks(cases, {
  salty: {
    tex: String.raw`S = \sum c\,m`,
    symbols: [{ tex: "S", key: "seasalt_S", unit: "g/L" }, c, m],
  },
  load: {
    tex: String.raw`L = \sum F\,m`,
    symbols: [{ tex: "L", key: "seasalt_L", unit: "g/a" }, F, m],
  },
  stays: { tex: STAYS, symbols: [tau, c, V, F] },
  joly: { tex: String.raw`T = \frac{c\,V}{F}`, symbols: [T, c, V, F] },
  clock: {
    tex: String.raw`\begin{gathered} T = \tau\left(1 - e^{-t/\tau}\right) \\ ${STAYS} \end{gathered}`,
    symbols: [T, t, tau, c, V, F],
  },
  kept: {
    tex: String.raw`\begin{gathered} G = c\,m\left(1 + \frac{t}{\tau}\right) \\ ${STAYS} \end{gathered}`,
    symbols: [{ tex: "G", key: "seasalt_G", unit: "g/L" }, c, m, t, tau, V, F],
  },
});
