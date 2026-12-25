import { exhibitChecks } from "../check-types";
import cases from "./staging.json";

export const CHECKS = exhibitChecks(cases, {
  three: {
    tex: String.raw`v = 3\,v_e \ln\frac{100}{100 - 80} = 3\,v_e \ln 5 = 4.83\,v_e`,
    symbols: [
      { tex: "v", key: "staging_v", unit: "km/s" },
      { tex: "v_e", key: "staging_ve", unit: "km/s" },
    ],
  },
  single: {
    tex: String.raw`v = v_e \ln\frac{100}{11.2} = 2.19\,v_e`,
    symbols: [
      { tex: "v", key: "staging_v", unit: "km/s" },
      { tex: "v_e", key: "staging_ve", unit: "km/s" },
    ],
  },
  saturn: {
    tex: String.raw`v = \sum_{k=1}^{3} v_k \ln\frac{m_k}{m_k - f_k} \approx 9.4 + 3.2`,
    symbols: [
      { tex: "v", key: "staging_v", unit: "km/s" },
      { tex: "v_k", key: "staging_vk", unit: "km/s" },
      { tex: "m_k", key: "staging_mk", unit: "t" },
      { tex: "f_k", key: "staging_fk", unit: "t" },
    ],
  },
  moon_burn: {
    tex: String.raw`v = v_3 \ln\frac{m_0}{m_1}, \qquad v_3 = 4.16\ \text{km/s}`,
    symbols: [
      { tex: "v", key: "staging_v", unit: "km/s" },
      { tex: "v_3", key: "staging_ve", unit: "km/s" },
      { tex: "m_0", key: "staging_m0", unit: "t" },
      { tex: "m_1", key: "staging_m1", unit: "t" },
    ],
  },
  most: {
    tex: String.raw`\pi = \left(\frac{e^{-v/(2 v_e)} - \varepsilon}{1 - \varepsilon}\right)^{2}`,
    symbols: [
      { tex: String.raw`\pi`, key: "staging_pi" },
      { tex: "v", key: "staging_v", unit: "km/s" },
      { tex: "v_e", key: "staging_ve", unit: "km/s" },
      { tex: String.raw`\varepsilon`, key: "staging_eps" },
    ],
  },
  split: {
    tex: String.raw`v = n\,v_e \ln\frac{1}{\varepsilon + (1 - \varepsilon)\,p}, \qquad n = 2`,
    symbols: [
      { tex: "v", key: "staging_v", unit: "km/s" },
      { tex: "n", key: "staging_n" },
      { tex: "v_e", key: "staging_ve", unit: "km/s" },
      { tex: String.raw`\varepsilon`, key: "staging_eps" },
      { tex: "p", key: "staging_p" },
    ],
  },
});
