import { exhibitChecks } from "../check-types";
import cases from "./fmradio.json";

const SWING = { tex: String.raw`\Delta f`, key: "fmradio_df", unit: "Hz" };
const HIGHEST = { tex: String.raw`f_\mathrm{max}`, key: "fmradio_fm", unit: "Hz" };
const LEAD = { tex: "G", key: "fmradio_G", unit: "dB" };
const SPREAD = { tex: "D", key: "fmradio_D" };
const IN_HEIGHT = { tex: String.raw`S_\mathrm{A}`, key: "fmradio_H", unit: "dB" };
const TUNE = { tex: "x", key: "fmradio_x" };
const STRENGTH = { tex: "r", key: "fmradio_r" };

export const CHECKS = exhibitChecks(cases, {
  width: {
    tex: String.raw`B = 2\,(\Delta f + f_\mathrm{max})`,
    symbols: [{ tex: "B", key: "fmradio_B", unit: "Hz" }, SWING, HIGHEST],
  },
  least: {
    tex: String.raw`D = \frac{\Delta f}{f_\mathrm{max}} = 1, \quad G = 10\,\lg 3`,
    symbols: [SPREAD, SWING, HIGHEST, LEAD],
  },
  radio: {
    tex: String.raw`G = 10\,\lg\left(3\,D^2\right), \quad D = 5`,
    symbols: [LEAD, SPREAD],
  },
  height: {
    tex: String.raw`S_\mathrm{A} = 10\,\lg\frac{\overline{x^2}}{r^2/2}`,
    symbols: [IN_HEIGHT, TUNE, STRENGTH],
  },
  beat: {
    tex: String.raw`\begin{aligned} S_\mathrm{F} &= S_\mathrm{A} + G \\ G &= 10\,\lg\left(3\,D^2\right) \end{aligned}`,
    symbols: [{ tex: String.raw`S_\mathrm{F}`, key: "fmradio_T", unit: "dB" }, IN_HEIGHT, LEAD, SPREAD],
  },
  thirty: {
    tex: String.raw`\begin{aligned} \tan\alpha &= \frac{r\,\sin\theta}{1 + r\,\cos\theta} \\ \alpha_\mathrm{max} &= \max_\theta \alpha \end{aligned}`,
    symbols: [
      { tex: String.raw`\alpha_\mathrm{max}`, key: "fmradio_alpha", unit: "°" },
      STRENGTH,
      { tex: String.raw`\theta`, key: "fmradio_theta", unit: "°" },
    ],
  },
});
