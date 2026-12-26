import { exhibitChecks } from "../check-types";
import cases from "./stairclimb.json";

const m = { tex: "m", key: "stairclimb_m", unit: "kg" };
const g = { tex: "g", key: "stairclimb_g", unit: "m/s²" };
const h = { tex: "h", key: "stairclimb_h", unit: "m" };
const eta = { tex: String.raw`\eta`, key: "stairclimb_eta" };
const rest = { tex: "r", key: "stairclimb_r", unit: "W/kg" };
const time = { tex: "t", key: "stairclimb_t", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  stairwell: {
    tex: String.raw`E = \frac{m\,g\,h}{\eta} + r\,m\,t`,
    symbols: [{ tex: "E", key: "stairclimb_E", unit: "J" }, m, g, h, eta, rest, time],
  },
  moving: {
    tex: String.raw`P_E = \frac{m\,g\,v}{\eta} + r\,m`,
    symbols: [
      { tex: "P_E", key: "stairclimb_PE", unit: "W" },
      m,
      g,
      { tex: "v", key: "stairclimb_v", unit: "m/s" },
      eta,
      rest,
    ],
  },
  work: {
    tex: String.raw`W = m\,g\,h`,
    symbols: [{ tex: "W", key: "stairclimb_W", unit: "J" }, m, g, h],
  },
  chocolate: {
    tex: String.raw`m_S = \frac{1}{q}\left(\frac{m\,g\,h}{\eta} + r\,m\,t\right)`,
    symbols: [
      { tex: "m_S", key: "stairclimb_mS", unit: "g" },
      { tex: "q", key: "stairclimb_q", unit: "J/g" },
      m,
      g,
      h,
      eta,
      rest,
      time,
    ],
  },
  run: {
    tex: String.raw`P = \frac{m\,g\,h}{t}`,
    symbols: [{ tex: "P", key: "stairclimb_P", unit: "W" }, m, g, h, time],
  },
});
