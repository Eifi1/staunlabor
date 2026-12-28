import { exhibitChecks } from "../check-types";
import cases from "./freereturn.json";

export const CHECKS = exhibitChecks(cases, {
  transit: {
    tex: String.raw`T = 138 \ldots 140\ \text{h}`,
    symbols: [{ tex: "T", key: "freereturn_flight", unit: "h" }],
  },
  start_speed: {
    tex: String.raw`\begin{gathered} v_0 = \sqrt{v^2 + 2\mu_E\left(\tfrac{1}{r_0} - \tfrac{1}{r}\right)} \\ v = 35\,538.4\ \text{ft/s} \\ \begin{aligned} r &= 6378.137\ \text{km} \\ &\quad + 182.445\ \text{nmi} \end{aligned} \end{gathered}`,
    symbols: [
      { tex: "v_0", key: "freereturn_start_speed", unit: "km/s" },
      { tex: "v", key: "freereturn_burnt_speed", unit: "km/s" },
      { tex: "r", key: "freereturn_burnt_far", unit: "km" },
      { tex: "r_0", key: "freereturn_start_far", unit: "km" },
      { tex: String.raw`\mu_E`, key: "freereturn_mu", unit: "km³/s²" },
    ],
  },
  rescue: {
    tex: String.raw`\begin{gathered} \Delta v = 37.8\ \text{ft/s} \\ 1\ \text{ft} = 0.3048\ \text{m} \end{gathered}`,
    symbols: [{ tex: String.raw`\Delta v`, key: "freereturn_push", unit: "m/s" }],
  },
  coast_home: {
    tex: String.raw`\begin{aligned} T &= 152\ \text{h} \\ &\quad - 2\ \text{h}\ 41\ \text{min}\ 47\ \text{s} \end{aligned}`,
    symbols: [{ tex: "T", key: "freereturn_flight", unit: "h" }],
  },
  air_speed: {
    tex: String.raw`v_a = 36\,210.6\ \text{ft/s}`,
    symbols: [{ tex: "v_a", key: "freereturn_air_speed", unit: "km/s" }],
  },
  no_moon: {
    tex: String.raw`\begin{gathered} v_0^2 = \mu_E\left(\frac{2}{r_0} - \frac{1}{a}\right) \\ T = 2\pi\sqrt{\frac{a^3}{\mu_E}} \end{gathered}`,
    symbols: [
      { tex: "v_0", key: "freereturn_start_speed", unit: "km/s" },
      { tex: "r_0", key: "freereturn_start_far", unit: "km" },
      { tex: "a", key: "freereturn_half", unit: "km" },
      { tex: "T", key: "freereturn_alone", unit: "h" },
      { tex: String.raw`\mu_E`, key: "freereturn_mu", unit: "km³/s²" },
    ],
  },
});
