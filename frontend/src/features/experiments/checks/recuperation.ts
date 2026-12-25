import { exhibitChecks } from "../check-types";
import cases from "./recuperation.json";

const SHARE = { tex: "q", key: "recuperation_q" };
const ETA = { tex: String.raw`\eta`, key: "recuperation_eta" };
const MASS = { tex: "m", key: "recuperation_m", unit: "kg" };
const FALL = { tex: "g", key: "recuperation_g", unit: "m/s²" };
const ANGLE = { tex: String.raw`\alpha`, key: "recuperation_alpha", unit: "°" };
const HELD = { tex: "F", key: "recuperation_F", unit: "N" };
const WAY = { tex: "s", key: "recuperation_s", unit: "m" };
const DOWN = { tex: String.raw`E_\downarrow`, key: "recuperation_Edown", unit: "J" };

const RATIO = String.raw`q = \eta^2\,\frac{m g \sin\alpha - F}{m g \sin\alpha + F}`;

export const CHECKS = exhibitChecks(cases, {
  spring: { tex: RATIO, symbols: [SHARE, ETA, MASS, FALL, ANGLE, HELD] },
  model_y: { tex: RATIO, symbols: [SHARE, ETA, MASS, FALL, ANGLE, HELD] },
  i7: {
    tex: String.raw`\frac{E_\uparrow}{s} = \frac{m g \sin\alpha + F}{\eta}`,
    symbols: [{ tex: String.raw`E_\uparrow`, key: "recuperation_Eup", unit: "J" }, WAY, MASS, FALL, ANGLE, HELD, ETA],
  },
  leaf: { tex: String.raw`q = \eta^2 \quad (F = 0)`, symbols: [SHARE, ETA, HELD] },
  limit: {
    tex: String.raw`E_\downarrow = P_\text{max}\,\frac{s}{v}`,
    symbols: [
      DOWN,
      { tex: String.raw`P_\text{max}`, key: "recuperation_Pmax", unit: "W" },
      WAY,
      { tex: "v", key: "recuperation_v", unit: "m/s" },
    ],
  },
  gentle: {
    tex: String.raw`E_\downarrow = \frac{m g h - F s}{\eta} < 0`,
    symbols: [DOWN, MASS, FALL, { tex: "h", key: "recuperation_h", unit: "m" }, HELD, WAY, ETA],
  },
});
