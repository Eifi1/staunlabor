import { exhibitChecks } from "../check-types";
import cases from "./lidar.json";

const TIME = { tex: "t", key: "lidar_t", unit: "ns" };
const AWAY = { tex: "d", key: "lidar_d", unit: "m" };
const LIGHT = { tex: "c", key: "lidar_c", unit: "m/ns" };
const REACH = { tex: "R", key: "lidar_R", unit: "m" };
const WHITE = { tex: String.raw`R_{\mathrm w}`, key: "lidar_Rw", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  time: {
    tex: String.raw`t = \frac{2\,d}{c}`,
    symbols: [TIME, AWAY, LIGHT],
  },
  black: {
    tex: String.raw`R = R_{\mathrm w}\,\sqrt{\frac{0.1}{0.9}}`,
    symbols: [REACH, WHITE],
  },
  glass: {
    tex: String.raw`\beta = 2^{\circ}`,
    symbols: [{ tex: String.raw`\beta`, key: "lidar_beta", unit: "°" }],
  },
  clock: {
    tex: String.raw`\Delta t = \frac{2\,\Delta d}{c}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "lidar_dt", unit: "ns" },
      { tex: String.raw`\Delta d`, key: "lidar_dd", unit: "m" },
      LIGHT,
    ],
  },
  mirror: {
    tex: String.raw`x' = 2\,x_{\mathrm m}`,
    symbols: [
      { tex: "x'", key: "lidar_x", unit: "m" },
      { tex: String.raw`x_{\mathrm m}`, key: "lidar_xm", unit: "m" },
    ],
  },
  slant: {
    tex: String.raw`R = R_{\mathrm w}\,\sqrt{\cos 60^{\circ}}`,
    symbols: [REACH, WHITE],
  },
});
