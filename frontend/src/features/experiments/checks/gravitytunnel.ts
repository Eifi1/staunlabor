import { exhibitChecks } from "../check-types";
import cases from "./gravitytunnel.json";

export const CHECKS = exhibitChecks(cases, {
  even: {
    tex: String.raw`T = \pi\,\sqrt{\frac{R}{g}}`,
    symbols: [
      { tex: "T", key: "gravitytunnel_T", unit: "s" },
      { tex: "R", key: "gravitytunnel_R", unit: "m" },
      { tex: "g", key: "gravitytunnel_g", unit: "m/s²" },
    ],
  },
  layered: {
    tex: String.raw`\begin{gathered} T = 2\int_0^R \frac{\mathrm{d}r}{v(r)} \\ v^2 = 2\int_r^R g(r')\,\mathrm{d}r' \end{gathered}`,
    symbols: [
      { tex: "T", key: "gravitytunnel_T", unit: "s" },
      { tex: "R", key: "gravitytunnel_R", unit: "m" },
      { tex: "r", key: "gravitytunnel_r", unit: "m" },
      { tex: "v", key: "gravitytunnel_v", unit: "m/s" },
      { tex: "g(r)", key: "gravitytunnel_gr", unit: "m/s²" },
    ],
  },
  paris: {
    tex: String.raw`t = R\left(1 - \cos\frac{D}{2R}\right)`,
    symbols: [
      { tex: "t", key: "gravitytunnel_t", unit: "km" },
      { tex: "R", key: "gravitytunnel_R", unit: "km" },
      { tex: "D", key: "gravitytunnel_D", unit: "km" },
    ],
  },
  pull: {
    tex: String.raw`\frac{g(r)}{g} = \frac{m(r)}{M}\,\frac{R^2}{r^2}`,
    symbols: [
      { tex: "g(r)", key: "gravitytunnel_gr", unit: "m/s²" },
      { tex: "g", key: "gravitytunnel_g", unit: "m/s²" },
      { tex: "m(r)", key: "gravitytunnel_m", unit: "kg" },
      { tex: "M", key: "gravitytunnel_M", unit: "kg" },
      { tex: "R", key: "gravitytunnel_R", unit: "m" },
      { tex: "r", key: "gravitytunnel_r", unit: "m" },
    ],
  },
  orbit: {
    tex: String.raw`v = \sqrt{g\,R}`,
    symbols: [
      { tex: "v", key: "gravitytunnel_v", unit: "m/s" },
      { tex: "g", key: "gravitytunnel_g", unit: "m/s²" },
      { tex: "R", key: "gravitytunnel_R", unit: "m" },
    ],
  },
  stepped: {
    tex: String.raw`\ddot{s} = -g(r)\,\frac{s}{r}`,
    symbols: [
      { tex: "s", key: "gravitytunnel_s", unit: "m" },
      { tex: "g(r)", key: "gravitytunnel_gr", unit: "m/s²" },
      { tex: "r", key: "gravitytunnel_r", unit: "m" },
    ],
  },
});
