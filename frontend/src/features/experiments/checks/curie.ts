import { exhibitChecks } from "../check-types";
import cases from "./curie.json";

export const CHECKS = exhibitChecks(cases, {
  exponent: {
    tex: String.raw`M \propto (T_c - T)^{\beta}, \qquad \beta = \frac{\ln(m_1/m_2)}{\ln(\varepsilon_1/\varepsilon_2)}, \quad \varepsilon = 1 - \frac{T}{T_c}`,
    symbols: [
      { tex: "M", key: "curie_M", unit: "A/m" },
      { tex: String.raw`T, T_c`, key: "curie_T", unit: "K" },
      { tex: String.raw`\beta`, key: "curie_beta" },
      { tex: String.raw`m_1, m_2`, key: "curie_m" },
      { tex: String.raw`\varepsilon_1, \varepsilon_2`, key: "curie_eps" },
    ],
  },
  paramagnet: {
    tex: String.raw`\chi = \frac{\mu_0\,n\,\mu_{\text{eff}}^2\,\mu_B^2}{3k_B\,(T - T_c)}, \qquad \mu_{\text{eff}} = \mu\sqrt{\frac{J+1}{J}}`,
    symbols: [
      { tex: String.raw`\chi`, key: "curie_chi" },
      { tex: "n", key: "curie_n", unit: "1/m³" },
      { tex: String.raw`\mu_{\text{eff}}, \mu`, key: "curie_mu", unit: "μ_B" },
      { tex: String.raw`\mu_0, \mu_B, k_B`, key: "curie_constants" },
      { tex: String.raw`T, T_c`, key: "curie_T", unit: "K" },
      { tex: "J", key: "curie_J" },
    ],
  },
  work: {
    tex: String.raw`W = \oint M\,\mathrm{d}B = \int_0^{B_0} \bigl(M(T_a, B) - M(T_h, B)\bigr)\,\mathrm{d}B \ \Big/\ \rho`,
    symbols: [
      { tex: "W", key: "curie_W", unit: "J/kg" },
      { tex: "M", key: "curie_M", unit: "A/m" },
      { tex: String.raw`B, B_0`, key: "curie_B", unit: "T" },
      { tex: String.raw`T_a, T_h`, key: "curie_Tah", unit: "°C" },
      { tex: String.raw`\rho`, key: "curie_rho", unit: "kg/m³" },
    ],
  },
  carnot: {
    tex: String.raw`\eta_C = 1 - \frac{T_a}{T_h}`,
    symbols: [
      { tex: String.raw`\eta_C`, key: "curie_etaC" },
      { tex: String.raw`T_a, T_h`, key: "curie_Tah_k", unit: "K" },
    ],
  },
  torque: {
    tex: String.raw`\tau = A\,R \int M\,\frac{\mathrm{d}B}{\mathrm{d}s}\,\mathrm{d}s = A\,R \int_{B(L)}^{B_0} \bigl(M(T_a, B) - M(T_h, B)\bigr)\,\mathrm{d}B`,
    symbols: [
      { tex: String.raw`\tau`, key: "curie_tau", unit: "N·m" },
      { tex: "A", key: "curie_A", unit: "m²" },
      { tex: "R", key: "curie_R", unit: "m" },
      { tex: "M", key: "curie_M", unit: "A/m" },
      { tex: String.raw`B, B_0`, key: "curie_B", unit: "T" },
      { tex: "s", key: "curie_s", unit: "m" },
      { tex: "L", key: "curie_L", unit: "m" },
      { tex: String.raw`T_a, T_h`, key: "curie_Tah", unit: "°C" },
    ],
  },
  cooling: {
    tex: String.raw`\frac{\mathrm{d}T}{\mathrm{d}t} = \frac{T_h - T}{\tau_h}\ \text{(water)}, \qquad \frac{\mathrm{d}T}{\mathrm{d}t} = \frac{T_a - T}{\tau_a}\ \text{(air)}, \qquad \tau = \frac{\rho\,c\,V}{h\,S}`,
    symbols: [
      { tex: "T", key: "curie_Trim", unit: "°C" },
      { tex: String.raw`T_a, T_h`, key: "curie_Tah", unit: "°C" },
      { tex: String.raw`\tau_h, \tau_a`, key: "curie_tauh", unit: "s" },
      { tex: String.raw`\rho\,c`, key: "curie_rhoc", unit: "J/(m³·K)" },
      { tex: "V/S", key: "curie_VS", unit: "m" },
      { tex: "h", key: "curie_h", unit: "W/(m²·K)" },
    ],
  },
});
