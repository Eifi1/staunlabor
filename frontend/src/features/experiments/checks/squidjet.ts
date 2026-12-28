import { exhibitChecks } from "../check-types";
import cases from "./squidjet.json";

const JET = { tex: "u", key: "squidjet_u", unit: "m/s" };
const SPEED = { tex: "v", key: "squidjet_v", unit: "m/s" };
const BODY = { tex: "m", key: "squidjet_m", unit: "kg" };
const WATER = { tex: "w", key: "squidjet_w", unit: "kg" };
const ALONG = { tex: "a", key: "squidjet_a", unit: "kg" };
const TOP = { tex: String.raw`v_1`, key: "squidjet_v1", unit: "m/s" };
const MOVED = { tex: "M", key: "squidjet_M", unit: "kg" };

export const CHECKS = exhibitChecks(cases, {
  thrust: {
    tex: String.raw`F = \frac{w}{\tau}\,u`,
    symbols: [
      { tex: "F", key: "squidjet_F", unit: "N" },
      WATER,
      { tex: String.raw`\tau`, key: "squidjet_tau", unit: "s" },
      JET,
    ],
  },
  efficiency: {
    tex: String.raw`\eta = \frac{2\,v_1\,u}{v_1^2 + u^2}`,
    symbols: [{ tex: String.raw`\eta`, key: "squidjet_eta" }, TOP, JET],
  },
  rocket: {
    tex: String.raw`v_1 = u\,\ln\frac{m + w + a}{m + a}`,
    symbols: [TOP, JET, BODY, WATER, ALONG],
  },
  refill: {
    tex: String.raw`v_2 = v_1\,\frac{m + a}{m + w + a}`,
    symbols: [{ tex: "v_2", key: "squidjet_v2", unit: "m/s" }, TOP, BODY, WATER, ALONG],
  },
  steps: {
    tex: String.raw`\begin{aligned} M\,\frac{\mathrm{d}v}{\mathrm{d}t} &= q\,u - D \\ M\,\frac{\mathrm{d}v}{\mathrm{d}t} &= -q\,v - D \end{aligned}`,
    symbols: [
      MOVED,
      SPEED,
      { tex: "t", key: "squidjet_t", unit: "s" },
      { tex: "q", key: "squidjet_q", unit: "kg/s" },
      JET,
      { tex: "D", key: "squidjet_D", unit: "N" },
    ],
  },
});
