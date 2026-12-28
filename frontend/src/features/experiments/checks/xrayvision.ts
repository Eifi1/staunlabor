import { exhibitChecks } from "../check-types";
import cases from "./xrayvision.json";

const BONE = { tex: "m_K", key: "xrayvision_mK", unit: "cm²/g" };
const BONE_DENSITY = { tex: String.raw`\varrho_K`, key: "xrayvision_rhoK", unit: "g/cm³" };
const FLESH = { tex: "m_F", key: "xrayvision_mF", unit: "cm²/g" };
const FLESH_DENSITY = { tex: String.raw`\varrho_F`, key: "xrayvision_rhoF", unit: "g/cm³" };
const THICK = { tex: "d", key: "xrayvision_d", unit: "cm" };

export const CHECKS = exhibitChecks(cases, {
  bone: {
    tex: String.raw`P = 1 - e^{-m_K\,\varrho_K\,d}`,
    symbols: [{ tex: "P", key: "xrayvision_P" }, BONE, BONE_DENSITY, THICK],
  },
  power: {
    tex: String.raw`n = \frac{\ln(\sigma_{Ca}/\sigma_O)}{\ln(20/8)}`,
    symbols: [
      { tex: "n", key: "xrayvision_n" },
      { tex: String.raw`\sigma_{Ca}`, key: "xrayvision_sigmaCa", unit: "cm²" },
      { tex: String.raw`\sigma_O`, key: "xrayvision_sigmaO", unit: "cm²" },
    ],
  },
  crossing: {
    tex: String.raw`\frac{a}{a + s} = \frac{1}{2}`,
    symbols: [
      { tex: "a", key: "xrayvision_a", unit: "cm²/g" },
      { tex: "s", key: "xrayvision_s", unit: "cm²/g" },
    ],
  },
  missing: {
    tex: String.raw`C = 1 - e^{-(m_K \varrho_K - m_F \varrho_F)\,d}`,
    symbols: [{ tex: "C", key: "xrayvision_C" }, BONE, BONE_DENSITY, FLESH, FLESH_DENSITY, THICK],
  },
  swapped: {
    tex: String.raw`\begin{aligned} m_S &= m_K - w\,(m_{Ca} - m_O) \\ C_S &= 1 - e^{-(m_S \varrho_K - m_F \varrho_F)\,d} \end{aligned}`,
    symbols: [
      { tex: "C_S", key: "xrayvision_Cs" },
      { tex: "m_S", key: "xrayvision_ms", unit: "cm²/g" },
      { tex: "w", key: "xrayvision_w" },
      { tex: String.raw`m_{Ca},\ m_O`, key: "xrayvision_mCaO", unit: "cm²/g" },
      BONE,
      FLESH,
      BONE_DENSITY,
      FLESH_DENSITY,
      THICK,
    ],
  },
  grain: {
    tex: String.raw`k = \frac{N - N_K}{\sqrt{N + N_K}}`,
    symbols: [
      { tex: "k", key: "xrayvision_k" },
      { tex: "N", key: "xrayvision_N" },
      { tex: "N_K", key: "xrayvision_NK" },
    ],
  },
});
