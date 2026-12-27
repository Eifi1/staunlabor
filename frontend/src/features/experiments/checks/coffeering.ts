import { exhibitChecks } from "../check-types";
import cases from "./coffeering.json";

const TIME = [
  { tex: "t", key: "coffeering_t", unit: "s" },
  { tex: "T", key: "coffeering_T", unit: "s" },
];
const SHARE = [
  { tex: "m", key: "coffeering_m", unit: "kg" },
  { tex: "m_0", key: "coffeering_m0", unit: "kg" },
];
const VAPOUR = [
  { tex: "D", key: "coffeering_D", unit: "m²/s" },
  { tex: String.raw`\Delta c`, key: "coffeering_dc", unit: "kg/m³" },
  { tex: String.raw`\rho`, key: "coffeering_rho", unit: "kg/m³" },
];

export const CHECKS = exhibitChecks(cases, {
  loss: {
    tex: String.raw`\frac{\dot M}{R} = 16.5\ \frac{\mu\text{g}}{\text{s}\cdot\text{cm}}`,
    symbols: [
      { tex: String.raw`\dot M`, key: "coffeering_Mdot", unit: "µg/s" },
      { tex: "R", key: "coffeering_R", unit: "cm" },
    ],
  },
  life: {
    tex: String.raw`T = \frac{\pi\,\rho\,R^2\,\theta_0}{16\,D\,\Delta c}`,
    symbols: [
      { tex: "T", key: "coffeering_T", unit: "s" },
      { tex: "R", key: "coffeering_R", unit: "m" },
      { tex: String.raw`\theta_0`, key: "coffeering_theta0", unit: "rad" },
      ...VAPOUR,
    ],
  },
  half: {
    tex: String.raw`\frac{m}{m_0} = \left[1 - \left(1 - \frac{t}{T}\right)^{3/4}\right]^{4/3}`,
    symbols: [...SHARE, ...TIME],
  },
  origin: {
    tex: String.raw`\begin{gathered} \left(1 - \frac{t}{T}\right)^{3/4} \\ + \left(1 - \frac{r_0^2}{R^2}\right)^{3/2} = 1 \end{gathered}`,
    symbols: [{ tex: "r_0", key: "coffeering_r0", unit: "m" }, { tex: "R", key: "coffeering_R", unit: "m" }, ...TIME],
  },
  bath: {
    tex: String.raw`\frac{m}{m_0} = \left[1 - \sqrt{1 - \frac{t}{T}}\right]^{2}`,
    symbols: [...SHARE, ...TIME],
  },
  rush: {
    tex: String.raw`\bar u = \frac{2\sqrt 2\,D\,\Delta c}{\pi\,\rho\,\theta\,\sqrt{R\,(R - r)}}`,
    symbols: [
      { tex: String.raw`\bar u`, key: "coffeering_u", unit: "m/s" },
      { tex: String.raw`\theta`, key: "coffeering_theta", unit: "rad" },
      { tex: "R", key: "coffeering_R", unit: "m" },
      { tex: "r", key: "coffeering_r", unit: "m" },
      ...VAPOUR,
    ],
  },
});
