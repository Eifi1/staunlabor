import { exhibitChecks } from "../check-types";
import cases from "./starspectrum.json";

const TEMPERATURE = { tex: "T", key: "starspectrum_T", unit: "K" };
const STEP = { tex: "E", key: "starspectrum_E", unit: "eV" };
const THERMAL = { tex: "kT", key: "starspectrum_kT", unit: "eV" };
const PRESSURE = { tex: "P_e", key: "starspectrum_Pe", unit: "Pa" };

export const CHECKS = exhibitChecks(cases, {
  peak: {
    tex: String.raw`\begin{gathered} n(T) = (1 - y)\,4\,e^{-E/(kT)} \\ n(T) \to \max \end{gathered}`,
    symbols: [{ tex: "n", key: "starspectrum_n" }, { tex: "y", key: "starspectrum_y" }, STEP, THERMAL],
  },
  hydrogen: {
    tex: String.raw`\frac{1}{n} \approx \frac{1}{4}\,e^{E/(kT)}`,
    symbols: [{ tex: "n", key: "starspectrum_n" }, STEP, THERMAL],
  },
  ionized: {
    tex: String.raw`\begin{gathered}\frac{N_+}{N} = \frac{2kT}{P_e}\,\frac{Z_+}{Z}\,L\,e^{-\chi/(kT)} \\ L = \left(\frac{2\pi m_e kT}{h^2}\right)^{3/2}\end{gathered}`,
    symbols: [
      { tex: "N, N_+", key: "starspectrum_N" },
      PRESSURE,
      { tex: "Z, Z_+", key: "starspectrum_Z" },
      { tex: String.raw`\chi`, key: "starspectrum_chi", unit: "eV" },
      { tex: "m_e", key: "starspectrum_me", unit: "kg" },
      { tex: "h", key: "starspectrum_h", unit: "J·s" },
      THERMAL,
    ],
  },
  calcium: {
    tex: String.raw`\frac{A\,n_{\mathrm{Ca}}}{n_{\mathrm{H}}}`,
    symbols: [
      { tex: "A", key: "starspectrum_A" },
      { tex: String.raw`n_{\mathrm{Ca}}`, key: "starspectrum_nCa" },
      { tex: String.raw`n_{\mathrm{H}}`, key: "starspectrum_nH" },
    ],
  },
  wien: {
    tex: String.raw`\lambda = \frac{b}{T}, \quad b = 2898\ \text{µm·K}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "starspectrum_lambda", unit: "nm" },
      { tex: "b", key: "starspectrum_b", unit: "µm·K" },
      TEMPERATURE,
    ],
  },
  helium: {
    tex: String.raw`n = 9\,e^{-E/(kT)}`,
    symbols: [{ tex: "n", key: "starspectrum_n" }, STEP, THERMAL],
  },
});
