import { exhibitChecks } from "../check-types";
import cases from "./protonmass.json";

const UP = { tex: "m_u", key: "protonmass_mu", unit: "MeV/c²" };
const DOWN = { tex: "m_d", key: "protonmass_md", unit: "MeV/c²" };
const SUM = { tex: "M_q", key: "protonmass_Mq", unit: "MeV/c²" };
const WHOLE = { tex: "M", key: "protonmass_M", unit: "kg" };

export const CHECKS = exhibitChecks(cases, {
  proton: { tex: String.raw`M_q = 2\,m_u + m_d`, symbols: [SUM, UP, DOWN] },
  neutron: { tex: String.raw`M_q = m_u + 2\,m_d`, symbols: [SUM, UP, DOWN] },
  matter: {
    tex: String.raw`f = \frac{M - M_t}{M}`,
    symbols: [{ tex: "f", key: "protonmass_f" }, WHOLE, { tex: "M_t", key: "protonmass_Mt", unit: "kg" }],
  },
  iron: {
    tex: String.raw`E = \frac{(M_l - M)\,c^2}{A}`,
    symbols: [
      { tex: "E", key: "protonmass_Eb", unit: "MeV" },
      { tex: "M_l", key: "protonmass_Ml", unit: "kg" },
      WHOLE,
      { tex: "c", key: "protonmass_c", unit: "m/s" },
      { tex: "A", key: "protonmass_A" },
    ],
  },
  water: {
    tex: String.raw`N = 3\,\frac{M}{m_\text{w}}`,
    symbols: [
      { tex: "N", key: "protonmass_N" },
      WHOLE,
      { tex: String.raw`m_\text{w}`, key: "protonmass_mw", unit: "kg" },
    ],
  },
  cage: {
    tex: String.raw`E \approx \frac{\hbar c}{r}`,
    symbols: [
      { tex: "E", key: "protonmass_E", unit: "MeV" },
      { tex: String.raw`\hbar c`, key: "protonmass_hc", unit: "MeV·fm" },
      { tex: "r", key: "protonmass_r", unit: "fm" },
    ],
  },
});
