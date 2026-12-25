import { exhibitChecks } from "../check-types";
import cases from "./eye.json";

export const CHECKS = exhibitChecks(cases, {
  fits: {
    tex: String.raw`L_0 = \frac{n}{P} = \frac{4/3}{60}`,
    symbols: [
      { tex: "L_0", key: "eye_L0", unit: "mm" },
      { tex: "n", key: "eye_n" },
      { tex: "P", key: "eye_P", unit: "dpt" },
    ],
  },
  longer: {
    tex: String.raw`\frac{\Delta L}{|F|} = 0.35\ \text{mm/dpt}`,
    symbols: [
      { tex: String.raw`\Delta L`, key: "eye_dL", unit: "mm" },
      { tex: "F", key: "eye_F", unit: "dpt" },
    ],
  },
  thirty: {
    tex: String.raw`d_N = \frac{1}{18.5 - 0.3\,a} \approx 11\ \text{cm}`,
    symbols: [
      { tex: "d_N", key: "eye_dN", unit: "m" },
      { tex: "a", key: "eye_a" },
    ],
  },
  glasses: {
    tex: String.raw`F = \frac{1}{1/K + t}`,
    symbols: [
      { tex: "F", key: "eye_F", unit: "dpt" },
      { tex: "K", key: "eye_K", unit: "dpt" },
      { tex: "t", key: "eye_t", unit: "m" },
    ],
  },
  blur: {
    tex: String.raw`\beta = p\,|\Delta D|, \qquad \Delta D = 0.5\ \text{dpt}`,
    symbols: [
      { tex: String.raw`\beta`, key: "eye_beta", unit: "rad" },
      { tex: "p", key: "eye_p", unit: "m" },
      { tex: String.raw`\Delta D`, key: "eye_dD", unit: "dpt" },
    ],
  },
  lens: {
    tex: String.raw`\frac{1}{R} = \frac{1}{R_0} + \frac{A}{6}\left(\frac{1}{R_6} - \frac{1}{R_0}\right)`,
    symbols: [
      { tex: "R", key: "eye_R", unit: "mm" },
      { tex: "R_0, R_6", key: "eye_R06", unit: "mm" },
      { tex: "A", key: "eye_A", unit: "dpt" },
    ],
  },
});
