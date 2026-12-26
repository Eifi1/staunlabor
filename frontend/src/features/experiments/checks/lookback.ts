import { exhibitChecks } from "../check-types";
import cases from "./lookback.json";

const symbol = (tex: string, name: string, unit?: string) => ({ tex, key: `lookback_${name}`, unit });
const TIME = symbol("t", "t");
const SIZE = symbol("a", "a");
const START = symbol("a_1", "a1");
const GROWTH = symbol("E", "E");
const HUBBLE = symbol("H_0", "H0", "km/s/Mpc");
const SPEED = symbol("c", "c", "km/s");

export const CHECKS = exhibitChecks(cases, {
  sun: {
    tex: String.raw`t = \frac{d}{c}`,
    symbols: [TIME, symbol("d", "d", "km"), SPEED],
  },
  age: {
    tex: String.raw`t = \frac{1}{H_0} \int_0^1 \frac{\mathrm{d}a}{a\,E}`,
    symbols: [TIME, HUBBLE, SIZE, GROWTH],
  },
  far: {
    tex: String.raw`\begin{gathered} D = \frac{r}{\theta} \\ r = 144.43\ \mathrm{Mpc} \\ \theta = 0.010411 \end{gathered}`,
    symbols: [symbol("D", "D"), symbol("r", "r", "Mpc"), symbol(String.raw`\theta`, "theta", "rad")],
  },
  near: {
    tex: String.raw`d_1 = a_1\,D = \frac{D}{1 + z}`,
    symbols: [symbol("d_1", "d1"), START, symbol("D", "D"), symbol("z", "z")],
  },
  young: {
    tex: String.raw`t = \frac{1}{H_0} \int_0^{a_1} \frac{\mathrm{d}a}{a\,E}`,
    symbols: [TIME, HUBBLE, START, SIZE, GROWTH],
  },
  edge: {
    tex: String.raw`\begin{gathered} H\,\ell = c \\ \ell = a\,\frac{c}{H_0} \int_a^1 \frac{\mathrm{d}a'}{a'^2\,E} \end{gathered}`,
    symbols: [symbol("H", "H", "km/s/Mpc"), symbol(String.raw`\ell`, "l"), SPEED, SIZE, HUBBLE, GROWTH],
  },
});
