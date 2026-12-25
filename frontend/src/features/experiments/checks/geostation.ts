import { exhibitChecks } from "../check-types";
import cases from "./geostation.json";

const PLACE = [
  { tex: String.raw`\varphi`, key: "geostation_phi", unit: "°" },
  { tex: String.raw`\Delta\lambda`, key: "geostation_dlambda", unit: "°" },
];
const RADII = [
  { tex: "R", key: "geostation_R", unit: "km" },
  { tex: "r", key: "geostation_r", unit: "km" },
];

export const CHECKS = exhibitChecks(cases, {
  height: {
    tex: String.raw`\begin{aligned} h &= \sqrt[3]{\frac{\mu\,T_E^2}{4\pi^2}} - R \\ T_E &= 86\,164.09\ \text{s} \end{aligned}`,
    symbols: [
      { tex: "h", key: "geostation_h", unit: "km" },
      { tex: String.raw`\mu`, key: "geostation_mu", unit: "km³/s²" },
      { tex: "T_E", key: "geostation_TE", unit: "s" },
      { tex: "R", key: "geostation_R", unit: "km" },
    ],
  },
  elevation: {
    tex: String.raw`\begin{aligned} \tan\varepsilon &= \frac{\cos\varphi - R/r}{\sin\varphi} \\ \varphi &= 45^\circ \end{aligned}`,
    symbols: [{ tex: String.raw`\varepsilon`, key: "geostation_epsilon", unit: "°" }, PLACE[0], ...RADII],
  },
  azimuth: {
    tex: String.raw`\begin{aligned} \tan(180^\circ - A) &= \frac{\tan\Delta\lambda}{\sin\varphi} \\ \varphi &= 45^\circ \\ \Delta\lambda &= 30^\circ \end{aligned}`,
    symbols: [{ tex: "A", key: "geostation_A", unit: "°" }, ...PLACE],
  },
  delay: {
    tex: String.raw`\tau = \frac{2h}{c}, \qquad h = 35\,786\ \text{km}`,
    symbols: [
      { tex: String.raw`\tau`, key: "geostation_tau", unit: "s" },
      { tex: "h", key: "geostation_h", unit: "km" },
      { tex: "c", key: "geostation_c", unit: "km/s" },
    ],
  },
  edge: {
    tex: String.raw`\cos\varphi_{\max} = \frac{R}{r}`,
    symbols: [{ tex: String.raw`\varphi_{\max}`, key: "geostation_phimax", unit: "°" }, ...RADII],
  },
  slip: {
    tex: String.raw`\begin{aligned} \delta &= 360^\circ\left(\frac{1}{T} - \frac{1}{T_E}\right) \\ T &= 2\pi\sqrt{\frac{r^3}{\mu}} \end{aligned}`,
    symbols: [
      { tex: String.raw`\delta`, key: "geostation_delta", unit: "°/s" },
      { tex: "T", key: "geostation_T", unit: "s" },
      { tex: "T_E", key: "geostation_TE", unit: "s" },
      { tex: "r", key: "geostation_r", unit: "km" },
      { tex: String.raw`\mu`, key: "geostation_mu", unit: "km³/s²" },
    ],
  },
});
