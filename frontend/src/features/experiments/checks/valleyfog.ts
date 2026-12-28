import { exhibitChecks } from "../check-types";
import cases from "./valleyfog.json";

const LATITUDE = { tex: String.raw`\varphi`, key: "valleyfog_phi", unit: "rad" };
const SUN = { tex: String.raw`\delta`, key: "valleyfog_delta", unit: "rad" };
const SUNSET = { tex: String.raw`\omega`, key: "valleyfog_omega", unit: "rad" };
const HEAT = { tex: "Q", key: "valleyfog_Q", unit: "J/m²" };
const DEPTH = { tex: "h", key: "valleyfog_h", unit: "m" };
const LACKS = { tex: "k", key: "valleyfog_k", unit: "K/m" };
const DENSITY = { tex: String.raw`\rho`, key: "valleyfog_rho", unit: "kg/m³" };
const CAPACITY = { tex: "c_p", key: "valleyfog_cp", unit: "J/(kg·K)" };

export const CHECKS = exhibitChecks(cases, {
  sunlight: {
    tex: String.raw`\begin{aligned} R_a = {}&\tfrac{24\cdot 60}{\pi}\,G\,d \\ &\cdot (\omega \sin\varphi \sin\delta \\ &\quad + \cos\varphi \cos\delta \sin\omega) \end{aligned}`,
    symbols: [
      { tex: "R_a", key: "valleyfog_Ra", unit: "MJ/m²" },
      { tex: "G", key: "valleyfog_G", unit: "MJ/(m²·min)" },
      { tex: "d", key: "valleyfog_d" },
      SUNSET,
      LATITUDE,
      SUN,
    ],
  },
  daylight: {
    tex: String.raw`\begin{aligned} D &= \tfrac{24}{\pi}\,\omega \\ \cos\omega &= -\tan\varphi \tan\delta \end{aligned}`,
    symbols: [{ tex: "D", key: "valleyfog_D", unit: "h" }, SUNSET, LATITUDE, SUN],
  },
  clears: {
    tex: String.raw`\begin{aligned} q\,(t - t_0) = (1 - A)\,\tfrac{S}{2}\,\bigl(&1 - \\ \cos\tfrac{\pi (t - t_a)}{D}&\bigr) \end{aligned}`,
    symbols: [
      { tex: "t", key: "valleyfog_t", unit: "s" },
      { tex: "t_0", key: "valleyfog_t0", unit: "s" },
      { tex: "t_a", key: "valleyfog_ta", unit: "s" },
      { tex: "D", key: "valleyfog_D", unit: "s" },
      { tex: "q", key: "valleyfog_q", unit: "K·m/s" },
      { tex: "A", key: "valleyfog_A" },
      { tex: "S", key: "valleyfog_S", unit: "K·m" },
    ],
  },
  rises: {
    tex: String.raw`\frac{\Delta T}{\Delta z} = \gamma - \frac{g}{c_p}`,
    symbols: [
      { tex: String.raw`\Delta T/\Delta z`, key: "valleyfog_rise", unit: "K/m" },
      { tex: String.raw`\gamma`, key: "valleyfog_gamma", unit: "K/m" },
      { tex: "g", key: "valleyfog_g", unit: "m/s²" },
      CAPACITY,
    ],
  },
  plain: {
    tex: String.raw`h = \sqrt{\frac{2\,Q}{\rho\,c_p\,k}}`,
    symbols: [DEPTH, HEAT, DENSITY, CAPACITY, LACKS],
  },
  pool: {
    tex: String.raw`\begin{aligned} Q = \int_0^h \bigl(&\rho\,c_p\,k\,(h - z) \\ &+ L\,w(z)\bigr)\,b(z)\,dz \end{aligned}`,
    symbols: [
      HEAT,
      DEPTH,
      { tex: "z", key: "valleyfog_z", unit: "m" },
      DENSITY,
      CAPACITY,
      LACKS,
      { tex: "L", key: "valleyfog_L", unit: "J/kg" },
      { tex: "w(z)", key: "valleyfog_w", unit: "kg/m³" },
      { tex: "b(z)", key: "valleyfog_b" },
    ],
  },
});
