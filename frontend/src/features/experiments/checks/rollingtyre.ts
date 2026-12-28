import { exhibitChecks } from "../check-types";
import cases from "./rollingtyre.json";

const WEIGHT = [
  { tex: "c", key: "rollingtyre_c" },
  { tex: "m", key: "rollingtyre_m", unit: "kg" },
  { tex: "g", key: "rollingtyre_g", unit: "m/s²" },
];
const SPEED = { tex: "v", key: "rollingtyre_v", unit: "m/s" };
const WAY = { tex: "s", key: "rollingtyre_s", unit: "m" };
const SQUARE = { tex: "k", key: "rollingtyre_k", unit: "N·s²/m²" };
const LINEAR = { tex: "b", key: "rollingtyre_b", unit: "N·s/m" };
const TIME = { tex: "T", key: "rollingtyre_T", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  report: {
    tex: String.raw`F = A + B\,v + C\,v^2`,
    symbols: [
      { tex: "F", key: "rollingtyre_F", unit: "N" },
      { tex: "A", key: "rollingtyre_A", unit: "N" },
      { tex: "B", key: "rollingtyre_b", unit: "N·s/m" },
      { tex: "C", key: "rollingtyre_k", unit: "N·s²/m²" },
      SPEED,
    ],
  },
  tyres: {
    tex: String.raw`F_R = c\,m\,g`,
    symbols: [{ tex: "F_R", key: "rollingtyre_FR", unit: "N" }, ...WEIGHT],
  },
  slow: {
    tex: String.raw`s \approx \frac{v^2}{2\,c\,g}`,
    symbols: [WAY, SPEED, WEIGHT[0], WEIGHT[2]],
  },
  way: {
    tex: String.raw`s = \frac{m}{2k}\,\ln\!\left(1 + \frac{k\,v^2}{c\,m\,g}\right)`,
    symbols: [WAY, SQUARE, SPEED, ...WEIGHT],
  },
  time: {
    tex: String.raw`T = \sqrt{\frac{m}{k\,c\,g}}\;\arctan\sqrt{\frac{k\,v^2}{c\,m\,g}}`,
    symbols: [TIME, SQUARE, SPEED, ...WEIGHT],
  },
  train: {
    tex: String.raw`s = \frac{m}{2k}\,\ln\frac{F(v)}{c\,m\,g} - \frac{b}{2k}\,T`,
    symbols: [WAY, { tex: "F(v)", key: "rollingtyre_F", unit: "N" }, LINEAR, SQUARE, TIME, ...WEIGHT],
  },
});
