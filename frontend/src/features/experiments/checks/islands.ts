import { exhibitChecks } from "../check-types";
import cases from "./islands.json";

export const CHECKS = exhibitChecks(cases, {
  tenfold: {
    tex: String.raw`\frac{S^*(10\,A)}{S^*(A)} \approx 2`,
    symbols: [
      { tex: "S^*", key: "islands_S" },
      { tex: "A", key: "islands_A", unit: "km²" },
    ],
  },
  balance: {
    tex: String.raw`X = e\,S^* = i\,(P - S^*)`,
    symbols: [
      { tex: "X", key: "islands_X", unit: "1/a" },
      { tex: "i", key: "islands_i", unit: "1/a" },
      { tex: "e", key: "islands_e", unit: "1/a" },
      { tex: "P", key: "islands_P" },
      { tex: "S^*", key: "islands_S" },
    ],
  },
  ninety: {
    tex: String.raw`t_{90} = \frac{2.303}{i + e}`,
    symbols: [
      { tex: "t_{90}", key: "islands_t90", unit: "a" },
      { tex: "i", key: "islands_i", unit: "1/a" },
      { tex: "e", key: "islands_e", unit: "1/a" },
    ],
  },
  scatter: {
    tex: String.raw`\sigma = \sqrt{\frac{X}{i + e}}`,
    symbols: [
      { tex: String.raw`\sigma`, key: "islands_sigma" },
      { tex: "X", key: "islands_X", unit: "1/a" },
      { tex: "i", key: "islands_i", unit: "1/a" },
      { tex: "e", key: "islands_e", unit: "1/a" },
    ],
  },
  farther: {
    tex: String.raw`\frac{S^*(100\,\mathrm{km^2})}{S^*(10\,\mathrm{km^2})} = \frac{12.15}{4.19}`,
    symbols: [{ tex: "S^*", key: "islands_S" }],
  },
  galapagos: {
    tex: String.raw`10^{z} \approx 2`,
    symbols: [{ tex: "z", key: "islands_z" }],
  },
});
