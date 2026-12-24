import { exhibitChecks } from "../check-types";
import cases from "./carbon.json";

export const CHECKS = exhibitChecks(cases, {
  half: {
    tex: String.raw`F = e^{-t / 8033\,\mathrm{a}}`,
    symbols: [
      { tex: "F", key: "carbon_F" },
      { tex: "t", key: "carbon_t", unit: "a" },
    ],
  },
  atoms: {
    tex: String.raw`n = 1.2 \cdot 10^{-12} \cdot \frac{N_\mathrm{A}}{M}\,m`,
    symbols: [
      { tex: "n", key: "carbon_n" },
      { tex: String.raw`N_\mathrm{A}`, key: "carbon_NA", unit: "1/mol" },
      { tex: "M", key: "carbon_M", unit: "g/mol" },
      { tex: "m", key: "carbon_m", unit: "g" },
    ],
  },
  scatter: {
    tex: String.raw`\sigma_t = 8033\,\mathrm{a} \cdot 0.0019 \cdot \sqrt{1.3407}`,
    symbols: [{ tex: String.raw`\sigma_t`, key: "carbon_st", unit: "a" }],
  },
  limit: {
    tex: String.raw`t_\mathrm{max} = 8033\,\mathrm{a} \cdot \ln\frac{r\,\sqrt{T}}{2\,\sqrt{2\,b}}`,
    symbols: [
      { tex: String.raw`t_\mathrm{max}`, key: "carbon_tmax", unit: "a" },
      { tex: "r", key: "carbon_r", unit: "1/min" },
      { tex: "T", key: "carbon_T", unit: "min" },
      { tex: "b", key: "carbon_b", unit: "1/min" },
    ],
  },
  contamination: {
    tex: String.raw`\Delta t = 8033\,\mathrm{a} \cdot \ln\frac{F\,(1 - c) + c}{F}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "carbon_dt", unit: "a" },
      { tex: "F", key: "carbon_F" },
      { tex: "c", key: "carbon_c" },
    ],
  },
  iceman: {
    tex: String.raw`p(J) \propto \exp\left(-\frac{\left(t - t_J\right)^2}{2\left(\sigma_t^2 + \sigma_J^2\right)}\right)`,
    symbols: [
      { tex: "p(J)", key: "carbon_p" },
      { tex: "J", key: "carbon_J" },
      { tex: "t", key: "carbon_t", unit: "a" },
      { tex: "t_J", key: "carbon_tJ", unit: "a" },
      { tex: String.raw`\sigma_t`, key: "carbon_st", unit: "a" },
      { tex: String.raw`\sigma_J`, key: "carbon_sJ", unit: "a" },
    ],
  },
});
