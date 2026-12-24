import { exhibitChecks } from "../check-types";
import cases from "./binding.json";

export const CHECKS = exhibitChecks(cases, {
  helium: {
    tex: String.raw`Q = \bigl(4\,M_1 - M\bigr)\,c^2`,
    symbols: [
      { tex: "Q", key: "binding_Q", unit: "MeV" },
      { tex: "M_1", key: "binding_mpieces", unit: "u" },
      { tex: "M", key: "binding_mwhole", unit: "u" },
      { tex: "c", key: "binding_c", unit: "m/s" },
    ],
  },
  carbon: {
    tex: String.raw`Q = \bigl(3\,M_1 - M\bigr)\,c^2`,
    symbols: [
      { tex: "Q", key: "binding_Q", unit: "MeV" },
      { tex: "M_1", key: "binding_mpieces", unit: "u" },
      { tex: "M", key: "binding_mwhole", unit: "u" },
      { tex: "c", key: "binding_c", unit: "m/s" },
    ],
  },
  nickel: {
    tex: String.raw`\frac{B}{A} = \frac{(Z\,m_\mathrm{H} + N\,m_\mathrm{n} - M)\,c^2}{A}`,
    symbols: [
      { tex: "B", key: "binding_B", unit: "MeV" },
      { tex: "A", key: "binding_A" },
      { tex: "Z", key: "binding_Z" },
      { tex: "N", key: "binding_N" },
      { tex: String.raw`m_\mathrm{H}`, key: "binding_mH", unit: "u" },
      { tex: String.raw`m_\mathrm{n}`, key: "binding_mn", unit: "u" },
      { tex: "M", key: "binding_mwhole", unit: "u" },
      { tex: "c", key: "binding_c", unit: "m/s" },
    ],
  },
  drop: {
    tex: String.raw`\frac{B}{A} \approx a_V - \frac{a_S}{A^{1/3}} - \frac{a_C\,Z(Z-1)}{A^{4/3}} - \frac{a_A\,(N-Z)^2}{A^2} + \frac{a_P}{A^{3/2}}`,
    symbols: [
      { tex: "B", key: "binding_B", unit: "MeV" },
      { tex: "A", key: "binding_A" },
      { tex: "Z", key: "binding_Z" },
      { tex: "N", key: "binding_N" },
      { tex: "a_V", key: "binding_aV", unit: "MeV" },
      { tex: "a_S", key: "binding_aS", unit: "MeV" },
      { tex: "a_C", key: "binding_aC", unit: "MeV" },
      { tex: "a_A", key: "binding_aA", unit: "MeV" },
      { tex: "a_P", key: "binding_aP", unit: "MeV" },
    ],
  },
  uranium: {
    tex: String.raw`Q = \bigl(M - M_1 - M_2 - 2\,m_\mathrm{n}\bigr)\,c^2`,
    symbols: [
      { tex: "Q", key: "binding_Q", unit: "MeV" },
      { tex: "M", key: "binding_mwhole", unit: "u" },
      { tex: "M_1,\\, M_2", key: "binding_mpieces", unit: "u" },
      { tex: String.raw`m_\mathrm{n}`, key: "binding_mn", unit: "u" },
      { tex: "c", key: "binding_c", unit: "m/s" },
    ],
  },
  sun: {
    tex: String.raw`\frac{\Delta m}{\Delta t} = \frac{L}{c^2}`,
    symbols: [
      { tex: String.raw`\Delta m`, key: "binding_dm", unit: "kg" },
      { tex: String.raw`\Delta t`, key: "binding_dt", unit: "s" },
      { tex: "L", key: "binding_L", unit: "W" },
      { tex: "c", key: "binding_c", unit: "m/s" },
    ],
  },
});
