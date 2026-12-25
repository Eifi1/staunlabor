import { exhibitChecks } from "../check-types";
import cases from "./dose.json";

export const CHECKS = exhibitChecks(cases, {
  plasma: {
    tex: String.raw`c(t) = \sum_i \frac{F\,D}{V}\,\frac{k_a}{k_a - k_e}\left(e^{-k_e (t - t_i)} - e^{-k_a (t - t_i)}\right)`,
    symbols: [
      { tex: "c", key: "dose_c", unit: "mg/L" },
      { tex: "F", key: "dose_F" },
      { tex: "D", key: "dose_D", unit: "mg" },
      { tex: "V", key: "dose_V", unit: "L" },
      { tex: "k_a", key: "dose_ka", unit: "1/h" },
      { tex: "k_e", key: "dose_ke", unit: "1/h" },
      { tex: "t_i", key: "dose_ti", unit: "h" },
    ],
  },
  peak: {
    tex: String.raw`t_{\max} = \frac{\ln(k_a/k_e)}{k_a - k_e}`,
    symbols: [
      { tex: String.raw`t_{\max}`, key: "dose_tmax", unit: "h" },
      { tex: "k_a", key: "dose_ka", unit: "1/h" },
      { tex: "k_e", key: "dose_ke", unit: "1/h" },
    ],
  },
  cmax: {
    tex: String.raw`c_{\max} = \frac{F\,D}{V}\,e^{-k_e\,t_{\max}}`,
    symbols: [
      { tex: String.raw`c_{\max}`, key: "dose_cmax", unit: "mg/L" },
      { tex: "F", key: "dose_F" },
      { tex: "D", key: "dose_D", unit: "mg" },
      { tex: "V", key: "dose_V", unit: "L" },
      { tex: String.raw`t_{\max}`, key: "dose_tmax", unit: "h" },
    ],
  },
  bedtime: {
    tex: String.raw`m = F\,D \cdot 2^{-\Delta t/t_{1/2}}`,
    symbols: [
      { tex: "m", key: "dose_m", unit: "mg" },
      { tex: "D", key: "dose_D", unit: "mg" },
      { tex: String.raw`\Delta t`, key: "dose_dt", unit: "h" },
      { tex: "t_{1/2}", key: "dose_thalf", unit: "h" },
    ],
  },
  smoker: {
    tex: String.raw`\frac{m_r}{m_n} = \frac{2^{-\Delta t/t_r}}{2^{-\Delta t/t_n}} = 2^{\Delta t\left(\frac{1}{t_n} - \frac{1}{t_r}\right)}`,
    symbols: [
      { tex: "m_r, m_n", key: "dose_mrn", unit: "mg" },
      { tex: "t_r, t_n", key: "dose_trn", unit: "h" },
      { tex: String.raw`\Delta t`, key: "dose_dt", unit: "h" },
    ],
  },
  repeats: {
    tex: String.raw`\sum_{k \ge 0} q^k = \frac{1}{1 - q}, \qquad q = 2^{-24\,\text{h}/t_{1/2}}`,
    symbols: [
      { tex: "q", key: "dose_q" },
      { tex: "k", key: "dose_k" },
      { tex: "t_{1/2}", key: "dose_thalf", unit: "h" },
    ],
  },
});
