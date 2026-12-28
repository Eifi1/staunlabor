import { exhibitChecks } from "../check-types";
import cases from "./giantatom.json";

const LEVEL = { tex: "n", key: "giantatom_level" };
const JUMP = { tex: "j", key: "giantatom_jump" };
const BOHR = { tex: "a_0", key: "giantatom_bohr", unit: "m" };
const RYDBERG = { tex: String.raw`\mathrm{Ry}`, key: "giantatom_rydberg", unit: "eV" };
const WAVE = {
  tex: String.raw`\nu = R_H\left(\frac{1}{n^2} - \frac{1}{(n+j)^2}\right)`,
  symbols: [
    { tex: String.raw`\nu`, key: "giantatom_frequency", unit: "Hz" },
    { tex: "R_H", key: "giantatom_rydberg_hz", unit: "Hz" },
    LEVEL,
    JUMP,
  ],
};

export const CHECKS = exhibitChecks(cases, {
  giant: {
    tex: "D = 2\\,a_0\\,n^2",
    symbols: [{ tex: "D", key: "giantatom_width", unit: "m" }, BOHR, LEVEL],
  },
  micron: {
    tex: "r = a_0\\,n^2",
    symbols: [{ tex: "r", key: "giantatom_radius", unit: "m" }, BOHR, LEVEL],
  },
  loose: {
    tex: String.raw`E = \frac{\mathrm{Ry}}{n^2}`,
    symbols: [{ tex: "E", key: "giantatom_binding", unit: "eV" }, RYDBERG, LEVEL],
  },
  first: WAVE,
  delta: WAVE,
  tear: {
    tex: String.raw`F = \frac{4\pi\varepsilon_0}{4\,e^3}\left(\frac{\mathrm{Ry}}{n^2}\right)^{2}`,
    symbols: [
      { tex: "F", key: "giantatom_field", unit: "V/m" },
      { tex: String.raw`\varepsilon_0`, key: "giantatom_epsilon", unit: "A·s/(V·m)" },
      { tex: "e", key: "giantatom_charge", unit: "C" },
      { ...RYDBERG, unit: "J" },
      LEVEL,
    ],
  },
});
