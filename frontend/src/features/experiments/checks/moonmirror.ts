import { exhibitChecks } from "../check-types";
import cases from "./moonmirror.json";

const DISTANCE = { tex: "d", key: "moonmirror_d", unit: "m" };
const BEAM = { tex: String.raw`\theta`, key: "moonmirror_theta", unit: "rad" };
const PRISM = { tex: "D", key: "moonmirror_D", unit: "m" };
const COUNT = { tex: "n", key: "moonmirror_n" };
const TELESCOPE = { tex: "a", key: "moonmirror_a", unit: "m" };
const WAVE = { tex: String.raw`\lambda`, key: "moonmirror_lambda", unit: "m" };
const LIGHT = { tex: "c", key: "moonmirror_c", unit: "m/s" };
const FIRED = { tex: "N_0", key: "moonmirror_N0" };
const HIT = { tex: "N_1", key: "moonmirror_N1" };
const CAUGHT = { tex: "N_2", key: "moonmirror_N2" };

export const CHECKS = exhibitChecks(cases, {
  trip: {
    tex: String.raw`t = \frac{2\,d}{c}`,
    symbols: [{ tex: "t", key: "moonmirror_t", unit: "s" }, DISTANCE, LIGHT],
  },
  pulse: {
    tex: String.raw`N_0 = \frac{E\,\lambda}{h\,c}`,
    symbols: [
      FIRED,
      { tex: "E", key: "moonmirror_E", unit: "J" },
      WAVE,
      { tex: "h", key: "moonmirror_h", unit: "J·s" },
      LIGHT,
    ],
  },
  there: {
    tex: String.raw`\frac{N_1}{N_0} = n\left(\frac{D}{\theta\,d}\right)^2`,
    symbols: [HIT, FIRED, COUNT, PRISM, BEAM, DISTANCE],
  },
  back: {
    tex: String.raw`\frac{N_2}{N_1} = 0.15\left(\frac{a\,D}{\lambda\,d}\right)^2`,
    symbols: [CAUGHT, HIT, TELESCOPE, PRISM, WAVE, DISTANCE],
  },
  ground: {
    tex: String.raw`N_2 = N_0\,\frac{p}{\pi}\,\frac{\pi a^2/4}{d^2}`,
    symbols: [CAUGHT, FIRED, { tex: "p", key: "moonmirror_p" }, TELESCOPE, DISTANCE],
  },
  millimetre: {
    tex: String.raw`T = \frac{\sigma_S^2 + \sigma_A^2}{(1\,\text{mm})^2\,\dot N}`,
    symbols: [
      { tex: "T", key: "moonmirror_T", unit: "s" },
      { tex: String.raw`\sigma_S`, key: "moonmirror_sigmaS", unit: "mm" },
      { tex: String.raw`\sigma_A`, key: "moonmirror_sigmaA", unit: "mm" },
      { tex: String.raw`\dot N`, key: "moonmirror_rate", unit: "1/s" },
    ],
  },
});
