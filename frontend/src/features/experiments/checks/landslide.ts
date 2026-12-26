import { exhibitChecks } from "../check-types";
import cases from "./landslide.json";

const FACTOR = { tex: "F", key: "landslide_F" };
const FRICTION = { tex: String.raw`\varphi`, key: "landslide_phi", unit: "°" };
const SLOPE = { tex: String.raw`\beta`, key: "landslide_beta", unit: "°" };
const SOIL_WEIGHT = { tex: String.raw`\gamma`, key: "landslide_gamma", unit: "kN/m³" };
const WATER_WEIGHT = { tex: String.raw`\gamma_w`, key: "landslide_gammaw", unit: "kN/m³" };
const DEPTH = { tex: "z", key: "landslide_z", unit: "m" };
const SLIDES = { tex: "h_c", key: "landslide_hc", unit: "m" };
const STANDS = { tex: String.raw`h_\infty`, key: "landslide_hinf", unit: "m" };
const RAIN = { tex: "R", key: "landslide_R", unit: "m/s" };
const ABOVE = { tex: "X", key: "landslide_X", unit: "m" };
const SEEP = { tex: "K", key: "landslide_K", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  dry: {
    tex: String.raw`F = \frac{\tan\varphi}{\tan\beta}`,
    symbols: [FACTOR, FRICTION, SLOPE],
  },
  roots: {
    tex: String.raw`F = \frac{c + d\,(\gamma-\gamma_w)\cos\beta\,\tan\varphi}{d\,\gamma\,\sin\beta}`,
    symbols: [
      FACTOR,
      { tex: "c", key: "landslide_c", unit: "kPa" },
      { tex: "d", key: "landslide_d", unit: "m" },
      SOIL_WEIGHT,
      WATER_WEIGHT,
      SLOPE,
      FRICTION,
    ],
  },
  water: {
    tex: String.raw`h_c = z\,\frac{\gamma}{\gamma_w}\left(1 - \frac{\tan\beta}{\tan\varphi}\right)`,
    symbols: [SLIDES, DEPTH, SOIL_WEIGHT, WATER_WEIGHT, SLOPE, FRICTION],
  },
  steepest: {
    tex: String.raw`\tan\beta = \left(1 - \frac{\gamma_w}{\gamma}\right)\tan\varphi`,
    symbols: [SLOPE, WATER_WEIGHT, SOIL_WEIGHT, FRICTION],
  },
  steady: {
    tex: String.raw`h_\infty = \frac{R\,X}{K\,\sin\beta\,\cos\beta}`,
    symbols: [STANDS, RAIN, ABOVE, SEEP, SLOPE],
  },
  day: {
    tex: String.raw`\begin{aligned} t_c &= -T\,\ln\left(1 - \frac{h_c}{h_\infty}\right) \\ T &= \frac{n\,h_\infty}{R} \end{aligned}`,
    symbols: [
      { tex: "t_c", key: "landslide_tc", unit: "s" },
      { tex: "T", key: "landslide_T", unit: "s" },
      SLIDES,
      STANDS,
      { tex: "n", key: "landslide_n" },
      RAIN,
    ],
  },
});
