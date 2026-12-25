import { exhibitChecks } from "../check-types";
import cases from "./chill.json";

export const CHECKS = exhibitChecks(cases, {
  chart: {
    tex: String.raw`T_\text{wc} = 13.12 + 0.6215\,T - 11.37\,V^{0.16} + 0.3965\,T\,V^{0.16}`,
    symbols: [
      { tex: String.raw`T_\text{wc}`, key: "chill_Twc", unit: "°C" },
      { tex: "T", key: "chill_T", unit: "°C" },
      { tex: "V", key: "chill_V", unit: "km/h" },
    ],
  },
  edge: {
    tex: String.raw`T_\text{wc} = 13.12 + 0.6215\,T - 11.37\,V^{0.16} + 0.3965\,T\,V^{0.16}`,
    symbols: [
      { tex: String.raw`T_\text{wc}`, key: "chill_Twc", unit: "°C" },
      { tex: "T", key: "chill_T", unit: "°C" },
      { tex: "V", key: "chill_V", unit: "km/h" },
    ],
  },
  canada: {
    tex: String.raw`T_\text{wc} = 13.12 + 0.6215\,T - 11.37\,V^{0.16} + 0.3965\,T\,V^{0.16}`,
    symbols: [
      { tex: String.raw`T_\text{wc}`, key: "chill_Twc", unit: "°C" },
      { tex: "T", key: "chill_T", unit: "°C" },
      { tex: "V", key: "chill_V", unit: "km/h" },
    ],
  },
  nws: {
    tex: String.raw`\begin{gathered} T_\text{wc,F} = 35.74 + 0.6215\,T_F - 35.75\,V_m^{0.16} + 0.4275\,T_F\,V_m^{0.16} \\ T_F = 1.8\,T + 32, \qquad V_m = V/1.609344 \end{gathered}`,
    symbols: [
      { tex: String.raw`T_\text{wc,F}`, key: "chill_TwcF", unit: "°F" },
      { tex: "T_F", key: "chill_TF", unit: "°F" },
      { tex: "V_m", key: "chill_Vm", unit: "mph" },
      { tex: "T", key: "chill_T", unit: "°C" },
      { tex: "V", key: "chill_V", unit: "km/h" },
    ],
  },
  cylinder: {
    tex: String.raw`\begin{gathered} \text{Nu} = 0.3 + \frac{0.62\,\text{Re}^{1/2}\,\text{Pr}^{1/3}}{\left[1 + (0.4/\text{Pr})^{2/3}\right]^{1/4}} \left[1 + \left(\frac{\text{Re}}{282\,000}\right)^{5/8}\right]^{4/5} \\ \text{Re} = \frac{v\,D}{\nu}, \qquad \text{Pr} = \frac{\mu\,c_p}{k}, \qquad v = \frac{2}{3}\,\frac{V}{3.6} + 1.34 \end{gathered}`,
    symbols: [
      { tex: String.raw`\text{Nu}`, key: "chill_Nu" },
      { tex: String.raw`\text{Re}`, key: "chill_Re" },
      { tex: String.raw`\text{Pr}`, key: "chill_Pr" },
      { tex: "v", key: "chill_vface", unit: "m/s" },
      { tex: "D", key: "chill_D", unit: "m" },
      { tex: String.raw`\nu`, key: "chill_nu", unit: "m²/s" },
      { tex: String.raw`\mu, c_p, k`, key: "chill_air" },
      { tex: "V", key: "chill_V", unit: "km/h" },
    ],
  },
  face: {
    tex: String.raw`\begin{gathered} Q = \frac{38 - T_s}{0.091} = (h_c + h_r)\,(T_s - T) \\ (h_{c0} + h_{r0})\,(T_s - T_\text{f}) = Q \end{gathered}`,
    symbols: [
      { tex: "Q", key: "chill_Q", unit: "W/m²" },
      { tex: "T_s", key: "chill_Ts", unit: "°C" },
      { tex: "T", key: "chill_T", unit: "°C" },
      { tex: "h_c, h_r", key: "chill_h", unit: "W/(m²·K)" },
      { tex: String.raw`h_{c0}, h_{r0}`, key: "chill_h0", unit: "W/(m²·K)" },
      { tex: String.raw`T_\text{f}`, key: "chill_Tf", unit: "°C" },
    ],
  },
});
