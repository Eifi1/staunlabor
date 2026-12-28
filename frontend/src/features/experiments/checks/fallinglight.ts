import { exhibitChecks } from "../check-types";
import cases from "./fallinglight.json";

const SHIFT = { tex: "z", key: "fallinglight_z" };
const PLACE = [
  { tex: "g", key: "fallinglight_g", unit: "m/s²" },
  { tex: "h", key: "fallinglight_h", unit: "m" },
  { tex: "c", key: "fallinglight_c", unit: "m/s" },
];

export const CHECKS = exhibitChecks(cases, {
  tower: {
    tex: String.raw`z = \frac{g\,h}{c^2}`,
    symbols: [SHIFT, ...PLACE],
  },
  both: {
    tex: String.raw`z_\downarrow - z_\uparrow = \frac{2\,g\,h}{c^2}`,
    symbols: [{ tex: String.raw`z_\downarrow,\ z_\uparrow`, key: "fallinglight_zz" }, ...PLACE],
  },
  metre: {
    tex: String.raw`v = \frac{g\,h}{c}`,
    symbols: [{ tex: "v", key: "fallinglight_v", unit: "m/s" }, ...PLACE],
  },
  step: {
    tex: String.raw`\Delta t = \frac{g\,h}{c^2}\,T`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "fallinglight_dt", unit: "s" },
      { tex: "T", key: "fallinglight_T", unit: "s" },
      ...PLACE,
    ],
  },
  skytree: {
    tex: String.raw`\Delta\nu = \frac{g\,h}{c^2}\,\nu`,
    symbols: [
      { tex: String.raw`\Delta\nu`, key: "fallinglight_dnu", unit: "Hz" },
      { tex: String.raw`\nu`, key: "fallinglight_nu", unit: "Hz" },
      ...PLACE,
    ],
  },
  flanks: {
    tex: String.raw`\begin{gathered} \frac{N_+ - N_-}{N_+ + N_-} \\ N_\pm \propto 1 - \frac{D}{1 + \left(2\,\frac{u/c \pm z}{W}\right)^2} \end{gathered}`,
    symbols: [
      { tex: "N_+, N_-", key: "fallinglight_N" },
      { tex: "D", key: "fallinglight_D" },
      { tex: "u", key: "fallinglight_u", unit: "m/s" },
      { tex: "c", key: "fallinglight_c", unit: "m/s" },
      SHIFT,
      { tex: "W", key: "fallinglight_W" },
    ],
  },
});
