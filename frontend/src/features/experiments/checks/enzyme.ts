import { exhibitChecks } from "../check-types";
import cases from "./enzyme.json";

export const CHECKS = exhibitChecks(cases, {
  half: {
    tex: String.raw`\frac{v}{v_{\max}} = \frac{S}{K_\mathrm{m} + S} = \frac{16.7}{16.7 + 16.7}`,
    symbols: [
      { tex: String.raw`v/v_{\max}`, key: "enzyme_v" },
      { tex: "S", key: "enzyme_S", unit: "mM" },
      { tex: String.raw`K_\mathrm{m}`, key: "enzyme_Km", unit: "mM" },
    ],
  },
  rival: {
    tex: String.raw`\frac{v}{v_{\max}} = \frac{S}{K_\mathrm{m}\left(1 + F/K_F\right) + S}`,
    symbols: [
      { tex: String.raw`v/v_{\max}`, key: "enzyme_v" },
      { tex: "S", key: "enzyme_S", unit: "mM" },
      { tex: String.raw`K_\mathrm{m}`, key: "enzyme_Km", unit: "mM" },
      { tex: "F", key: "enzyme_F", unit: "mM" },
      { tex: "K_F", key: "enzyme_KF", unit: "mM" },
    ],
  },
  turned: {
    tex: String.raw`T = \frac{1}{k_\mathrm{cat}} + \frac{K_\mathrm{m}}{k_\mathrm{cat}\,S} = 1 + \frac{16.7}{4}`,
    symbols: [
      { tex: "T", key: "enzyme_T", unit: "s" },
      { tex: String.raw`k_\mathrm{cat}`, key: "enzyme_kcat", unit: "1/s" },
      { tex: String.raw`K_\mathrm{m}`, key: "enzyme_Km", unit: "mM" },
      { tex: "S", key: "enzyme_S", unit: "mM" },
    ],
  },
  counted: {
    tex: String.raw`\frac{n}{N\,t} \approx k_\mathrm{cat}\,\frac{S}{K_\mathrm{m} + S} = \frac{1}{2}`,
    symbols: [
      { tex: "n", key: "enzyme_n" },
      { tex: "N", key: "enzyme_N" },
      { tex: "t", key: "enzyme_t", unit: "s" },
      { tex: String.raw`k_\mathrm{cat}`, key: "enzyme_kcat", unit: "1/s" },
      { tex: "S", key: "enzyme_S", unit: "mM" },
      { tex: String.raw`K_\mathrm{m}`, key: "enzyme_Km", unit: "mM" },
    ],
  },
  scarce: {
    tex: String.raw`\frac{X}{E_0} \approx \frac{S}{K_\mathrm{m} + S}, \qquad E_0 = \frac{S}{1000}`,
    symbols: [
      { tex: "X", key: "enzyme_X", unit: "mM" },
      { tex: "E_0", key: "enzyme_E0", unit: "mM" },
      { tex: "S", key: "enzyme_S", unit: "mM" },
      { tex: String.raw`K_\mathrm{m}`, key: "enzyme_Km", unit: "mM" },
    ],
  },
  middle: {
    tex: String.raw`\begin{aligned} 0.0454\,t &= \left(1 + \frac{S_0}{K_F} + \frac{S_0}{K_G}\right)\ln\frac{S_0}{S_0 - P} \\ &\quad + P\left(\frac{1}{K_\mathrm{m}} - \frac{1}{K_F} - \frac{1}{K_G}\right) \end{aligned}`,
    symbols: [
      { tex: "t", key: "enzyme_t", unit: "min" },
      { tex: "S_0", key: "enzyme_S0", unit: "mM" },
      { tex: "P", key: "enzyme_P", unit: "mM" },
      { tex: String.raw`K_\mathrm{m}`, key: "enzyme_Km", unit: "mM" },
      { tex: "K_F", key: "enzyme_KF", unit: "mM" },
      { tex: "K_G", key: "enzyme_KG", unit: "mM" },
    ],
  },
});
