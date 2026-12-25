import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./spacejunk.json";

const BAND: CheckSymbol[] = [
  { tex: "a", key: "spacejunk_a", unit: "m" },
  { tex: "v_0", key: "spacejunk_v0", unit: "m/s" },
  { tex: String.raw`\varrho`, key: "spacejunk_rho", unit: "kg/m³" },
  { tex: "c_D", key: "spacejunk_cD" },
  { tex: "N_0", key: "spacejunk_N0" },
  { tex: "W", key: "spacejunk_W" },
  { tex: "m/A", key: "spacejunk_mA", unit: "kg/m²" },
  { tex: "v", key: "spacejunk_v", unit: "m/s" },
];
const CRITICAL: CheckSymbol = { tex: "N_c", key: "spacejunk_Nc" };
const SATELLITES: CheckSymbol = { tex: "N", key: "spacejunk_N" };
const FRAGMENTS: CheckSymbol = { tex: "F", key: "spacejunk_F" };
const CEILING: CheckSymbol = { tex: String.raw`F_\infty`, key: "spacejunk_Finf" };
const HIT: CheckSymbol = { tex: String.raw`\sigma_f`, key: "spacejunk_sf", unit: "m²" };
const MEET: CheckSymbol = { tex: String.raw`\sigma_i`, key: "spacejunk_si", unit: "m²" };

export const CHECKS = exhibitChecks(cases, {
  runaway: {
    tex: String.raw`N_c = \frac{4\pi\,a^3\,v_0\,\varrho\,c_D}{N_0\,W\,(m/A)\,v\,\sigma_f}`,
    symbols: [CRITICAL, ...BAND, HIT],
  },
  ceiling: {
    tex: String.raw`F_\infty = N\,\frac{\sigma_i}{\sigma_f}\,\frac{N/N_c}{1 - N/N_c}`,
    symbols: [CEILING, SATELLITES, CRITICAL, MEET, HIT],
  },
  doubling: {
    tex: String.raw`F(t_2) = 2\,F(0)`,
    symbols: [FRAGMENTS, { tex: "t_2", key: "spacejunk_t2", unit: "a" }],
  },
  best_case: {
    tex: String.raw`F_\infty \approx 2\,F(0) = 400`,
    symbols: [CEILING, FRAGMENTS],
  },
  ten_years: {
    tex: String.raw`\begin{aligned} P &= 1 - e^{-C\,T} \\ C &= \frac{v}{U}\left(\tfrac{1}{2}\sigma_i N^2 + \sigma_f N F\right) \end{aligned}`,
    symbols: [
      { tex: "P", key: "spacejunk_P" },
      { tex: "C", key: "spacejunk_C", unit: "1/a" },
      { tex: "T", key: "spacejunk_T", unit: "a" },
      { tex: "v", key: "spacejunk_v", unit: "m/s" },
      { tex: "U", key: "spacejunk_U", unit: "m³" },
      MEET,
      HIT,
      SATELLITES,
      FRAGMENTS,
    ],
  },
  air: {
    tex: String.raw`\begin{aligned} &\varrho(525\ \text{km}) \\ &\quad \approx \sqrt{\varrho(500\ \text{km})\,\varrho(550\ \text{km})} \end{aligned}`,
    symbols: [{ tex: String.raw`\varrho`, key: "spacejunk_rho", unit: "kg/m³" }],
  },
});
