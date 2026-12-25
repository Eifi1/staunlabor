import { exhibitChecks } from "../check-types";
import cases from "./whitedwarf.json";

export const CHECKS = exhibitChecks(cases, {
  limit: {
    tex: String.raw`\begin{gathered} \frac{M_\text{max}}{M_\odot} \approx 1.46\left(\frac{\mu_e}{2}\right)^{-2} \\ \mu_e = 2 \end{gathered}`,
    symbols: [
      { tex: String.raw`M_\text{max}`, key: "whitedwarf_Mmax", unit: "kg" },
      { tex: String.raw`M_\odot`, key: "whitedwarf_Msun", unit: "kg" },
      { tex: String.raw`\mu_e`, key: "whitedwarf_mue" },
    ],
  },
  iron: {
    tex: String.raw`\begin{gathered} \frac{M_\text{max}}{M_\odot} \approx 1.46\left(\frac{\mu_e}{2}\right)^{-2} \\ \mu_e = \frac{56}{26} \end{gathered}`,
    symbols: [
      { tex: String.raw`M_\text{max}`, key: "whitedwarf_Mmax", unit: "kg" },
      { tex: String.raw`M_\odot`, key: "whitedwarf_Msun", unit: "kg" },
      { tex: String.raw`\mu_e`, key: "whitedwarf_mue" },
    ],
  },
  sirius: {
    tex: String.raw`\begin{aligned} R &= 0.008098\,R_\odot \\ R_\odot &= 695\,700\ \text{km} \end{aligned}`,
    symbols: [
      { tex: "R", key: "whitedwarf_R", unit: "km" },
      { tex: String.raw`R_\odot`, key: "whitedwarf_Rsun", unit: "km" },
    ],
  },
  eridani: {
    tex: String.raw`\begin{aligned} R &= 0.01308\,R_\odot \\ R_\odot &= 695\,700\ \text{km} \end{aligned}`,
    symbols: [
      { tex: "R", key: "whitedwarf_R", unit: "km" },
      { tex: String.raw`R_\odot`, key: "whitedwarf_Rsun", unit: "km" },
    ],
  },
  one_sun: {
    tex: String.raw`\begin{aligned} M &= 1.0022\,M_\odot\left(\frac{m_p}{m_u}\right)^{2} \\ R &= 5548.7\ \text{km}\cdot\frac{m_p}{m_u} \end{aligned}`,
    symbols: [
      { tex: "M", key: "whitedwarf_M", unit: "kg" },
      { tex: String.raw`M_\odot`, key: "whitedwarf_Msun", unit: "kg" },
      { tex: "m_p", key: "whitedwarf_mp", unit: "kg" },
      { tex: "m_u", key: "whitedwarf_mu", unit: "kg" },
      { tex: "R", key: "whitedwarf_R", unit: "km" },
    ],
  },
  heavy: {
    tex: String.raw`\begin{aligned} M &= 1.3469\,M_\odot\left(\frac{m_p}{m_u}\right)^{2} \\ \varrho_c &= 1000\ \frac{\text{t}}{\text{cm}^3}\cdot\frac{m_u}{m_p} \end{aligned}`,
    symbols: [
      { tex: "M", key: "whitedwarf_M", unit: "kg" },
      { tex: String.raw`M_\odot`, key: "whitedwarf_Msun", unit: "kg" },
      { tex: "m_p", key: "whitedwarf_mp", unit: "kg" },
      { tex: "m_u", key: "whitedwarf_mu", unit: "kg" },
      { tex: String.raw`\varrho_c`, key: "whitedwarf_rhoc", unit: "t/cm³" },
    ],
  },
});
