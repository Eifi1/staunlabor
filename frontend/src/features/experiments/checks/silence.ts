import { exhibitChecks } from "../check-types";
import cases from "./silence.json";

export const CHECKS = exhibitChecks(cases, {
  late: {
    tex: String.raw`r = \sqrt{2\,(1 - \cos 2\pi f \tau)} = 0.375`,
    symbols: [
      { tex: "r", key: "silence_r" },
      { tex: "f", key: "silence_f", unit: "Hz" },
      { tex: String.raw`\tau`, key: "silence_tau", unit: "s" },
    ],
  },
  doubled: {
    tex: String.raw`L = 20 \log_{10} 2 = 6.02\ \mathrm{dB}`,
    symbols: [{ tex: "L", key: "silence_L", unit: "dB" }],
  },
  weak: {
    tex: String.raw`L = 20 \log_{10} (1 - g) = -20\ \mathrm{dB}`,
    symbols: [
      { tex: "L", key: "silence_L", unit: "dB" },
      { tex: "g", key: "silence_g" },
    ],
  },
  ears: {
    tex: String.raw`r = 2\left|\sin \frac{\pi f d}{c}\right| = 2.00`,
    symbols: [
      { tex: "r", key: "silence_r" },
      { tex: "f", key: "silence_f", unit: "Hz" },
      { tex: "d", key: "silence_d", unit: "m" },
      { tex: "c", key: "silence_c", unit: "m/s" },
    ],
  },
  knock: {
    tex: String.raw`r^2 = \frac{\int \left(p(t) - p(t - \tau)\right)^2 \mathrm{d}t}{\int p(t)^2\, \mathrm{d}t}`,
    symbols: [
      { tex: "r", key: "silence_r" },
      { tex: "p", key: "silence_p" },
      { tex: "t", key: "silence_t", unit: "s" },
      { tex: String.raw`\tau`, key: "silence_tau", unit: "s" },
    ],
  },
  patch: {
    tex: String.raw`b = 0.088\,\lambda = 0.088\,\frac{c}{f} = 10.1\ \mathrm{cm}`,
    symbols: [
      { tex: "b", key: "silence_b", unit: "m" },
      { tex: String.raw`\lambda`, key: "silence_lambda", unit: "m" },
      { tex: "c", key: "silence_c", unit: "m/s" },
      { tex: "f", key: "silence_f", unit: "Hz" },
    ],
  },
});
