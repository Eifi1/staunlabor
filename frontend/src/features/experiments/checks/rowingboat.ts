import { exhibitChecks } from "../check-types";
import cases from "./rowingboat.json";

const CREW = { tex: "m_c", key: "rowingboat_mc", unit: "kg" };
const HULL = { tex: "m_b", key: "rowingboat_mb", unit: "kg" };
const SPEED = { tex: "v", key: "rowingboat_v", unit: "m/s" };
const MEAN = { tex: String.raw`\bar v`, key: "rowingboat_mean", unit: "m/s" };
const CUBES = { tex: String.raw`\overline{v^3}`, key: "rowingboat_cubes", unit: "m³/s³" };
const LOST = {
  tex: String.raw`q = 1 - \frac{\bar v}{\sqrt[3]{\overline{v^3}}}`,
  symbols: [{ tex: "q", key: "rowingboat_q", unit: "%" }, MEAN, CUBES],
};

export const CHECKS = exhibitChecks(cases, {
  ratio: {
    tex: String.raw`\frac{v_b}{v_c} = \frac{m_c}{m_b}`,
    symbols: [
      { tex: "v_b", key: "rowingboat_vb", unit: "m/s" },
      { tex: "v_c", key: "rowingboat_vc", unit: "m/s" },
      CREW,
      HULL,
    ],
  },
  scatter: {
    tex: String.raw`s = \frac{1}{\bar v}\sqrt{\overline{(v - \bar v)^2}}`,
    symbols: [{ tex: "s", key: "rowingboat_s", unit: "%" }, SPEED, MEAN],
  },
  waste: {
    tex: String.raw`p = 1 - \frac{\bar v^{\,3}}{\overline{v^3}}`,
    symbols: [{ tex: "p", key: "rowingboat_p", unit: "%" }, MEAN, CUBES],
  },
  slow: LOST,
  fast: LOST,
  surge: {
    tex: String.raw`u = \frac{m_c}{m_c + m_b}\cdot\frac{2\,d}{t_g}`,
    symbols: [
      { tex: "u", key: "rowingboat_u", unit: "m/s" },
      CREW,
      HULL,
      { tex: "d", key: "rowingboat_d", unit: "m" },
      { tex: "t_g", key: "rowingboat_tg", unit: "s" },
    ],
  },
});
