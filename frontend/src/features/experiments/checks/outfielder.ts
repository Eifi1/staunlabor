import { exhibitChecks } from "../check-types";
import cases from "./outfielder.json";

const PLACE = { tex: "x_T", key: "outfielder_x", unit: "m" };
const SPEED = { tex: "v", key: "outfielder_v", unit: "m/s" };
const STEEP = { tex: String.raw`\beta`, key: "outfielder_alpha", unit: "°" };
const FALL = { tex: "g", key: "outfielder_g", unit: "m/s²" };
const IMAGE = [
  { tex: String.raw`\alpha`, key: "outfielder_beta", unit: "°" },
  { tex: "t", key: "outfielder_t", unit: "s" },
];
/** The three balls in air: the same law, whose landing has no closed form. */
const IN_AIR = {
  tex: String.raw`\vec a = \vec g - k\,v\,\vec v`,
  symbols: [
    { tex: String.raw`\vec a`, key: "outfielder_a", unit: "m/s²" },
    { tex: String.raw`\vec g`, key: "outfielder_g", unit: "m/s²" },
    { tex: "k", key: "outfielder_k", unit: "1/m" },
    SPEED,
  ],
};

export const CHECKS = exhibitChecks(cases, {
  front: IN_AIR,
  behind: IN_AIR,
  steep: IN_AIR,
  no_air: { tex: String.raw`x_T = \frac{v^2 \sin 2\beta}{g}`, symbols: [PLACE, SPEED, STEEP, FALL] },
  even: {
    tex: String.raw`\frac{\mathrm{d}(\tan\alpha)}{\mathrm{d}t} = \frac{g}{2\,v\cos\beta}`,
    symbols: [...IMAGE, FALL, SPEED, STEEP],
  },
  meets: { tex: String.raw`\frac{\mathrm{d}^2(\tan\alpha)}{\mathrm{d}t^2} = 0`, symbols: IMAGE },
});
