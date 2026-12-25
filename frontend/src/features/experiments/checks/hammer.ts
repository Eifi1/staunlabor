import { exhibitChecks } from "../check-types";
import cases from "./hammer.json";

export const CHECKS = exhibitChecks(cases, {
  claw: {
    tex: String.raw`v_\text{s} = e\,v`,
    symbols: [
      { tex: String.raw`v_\text{s}`, key: "hammer_vs", unit: "m/s" },
      { tex: "e", key: "hammer_e" },
      { tex: "v", key: "hammer_v", unit: "m/s" },
    ],
  },
  quiet: {
    tex: String.raw`r_0 = \frac{e}{1 + e}`,
    symbols: [
      { tex: "r_0", key: "hammer_r0" },
      { tex: "e", key: "hammer_e" },
    ],
  },
  late: {
    tex: String.raw`u = e\,(1 - r)\,v - r\,v`,
    symbols: [
      { tex: "u", key: "hammer_u", unit: "m/s" },
      { tex: "e", key: "hammer_e" },
      { tex: "r", key: "hammer_r" },
      { tex: "v", key: "hammer_v", unit: "m/s" },
    ],
  },
  impulse: {
    tex: String.raw`J = M\,(v + u)`,
    symbols: [
      { tex: "J", key: "hammer_J", unit: "N·s" },
      { tex: "M", key: "hammer_M", unit: "kg" },
      { tex: "v", key: "hammer_v", unit: "m/s" },
      { tex: "u", key: "hammer_u", unit: "m/s" },
    ],
  },
  contact: {
    tex: String.raw`T = \frac{\pi}{2}\sqrt{\frac{M}{k}}\,(1 + e)`,
    symbols: [
      { tex: "T", key: "hammer_T", unit: "s" },
      { tex: "M", key: "hammer_M", unit: "kg" },
      { tex: "k", key: "hammer_k", unit: "N/m" },
      { tex: "e", key: "hammer_e" },
    ],
  },
  peak: {
    tex: String.raw`F = v\,\sqrt{(1 - r)\,k\,M}`,
    symbols: [
      { tex: "F", key: "hammer_F", unit: "N" },
      { tex: "v", key: "hammer_v", unit: "m/s" },
      { tex: "r", key: "hammer_r" },
      { tex: "k", key: "hammer_k", unit: "N/m" },
      { tex: "M", key: "hammer_M", unit: "kg" },
    ],
  },
});
