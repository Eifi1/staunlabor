import { exhibitChecks } from "../check-types";
import cases from "./iodineclock.json";

const WAIT = [
  { tex: "t", key: "iodineclock_t", unit: "s" },
  { tex: "S", key: "iodineclock_S", unit: "mol/l" },
  { tex: "k", key: "iodineclock_k", unit: "l/(mol·s)" },
  { tex: "P", key: "iodineclock_P", unit: "mol/l" },
  { tex: "I", key: "iodineclock_I", unit: "mol/l" },
];

export const CHECKS = exhibitChecks(cases, {
  forty_degrees: { tex: String.raw`t \approx \frac{S}{2\,k\,P\,I}`, symbols: WAIT },
  thirty_degrees: { tex: String.raw`t \approx \frac{S}{2\,k\,P\,I}`, symbols: WAIT },
  half_iodide: {
    tex: String.raw`\frac{t}{t_0} = \frac{153.9\ \text{s}}{75.6\ \text{s}}`,
    symbols: [
      { tex: "t", key: "iodineclock_thalf", unit: "s" },
      { tex: "t_0", key: "iodineclock_twhole", unit: "s" },
    ],
  },
  energy: {
    tex: String.raw`\ln k = \ln A - \frac{E}{R\,T}`,
    symbols: [
      { tex: "k", key: "iodineclock_k", unit: "l/(mol·s)" },
      { tex: "A", key: "iodineclock_A", unit: "l/(mol·s)" },
      { tex: "E", key: "iodineclock_E", unit: "J/mol" },
      { tex: "R", key: "iodineclock_R", unit: "J/(mol·K)" },
      { tex: "T", key: "iodineclock_T", unit: "K" },
    ],
  },
  ten_degrees: {
    tex: String.raw`\frac{k_2}{k_1} = e^{\,6218.4\ \text{K}\,(1/T_1 - 1/T_2)}`,
    symbols: [
      { tex: "k_1", key: "iodineclock_k1", unit: "l/(mol·s)" },
      { tex: "k_2", key: "iodineclock_k2", unit: "l/(mol·s)" },
      { tex: "T_1", key: "iodineclock_T1", unit: "K" },
      { tex: "T_2", key: "iodineclock_T2", unit: "K" },
    ],
  },
  summed: {
    tex: String.raw`t = \sum \frac{\Delta x}{k\,P\,I}`,
    symbols: [
      { tex: "t", key: "iodineclock_t", unit: "s" },
      { tex: String.raw`\Delta x`, key: "iodineclock_dx", unit: "mol/l" },
      { tex: "k", key: "iodineclock_k", unit: "l/(mol·s)" },
      { tex: "P", key: "iodineclock_P", unit: "mol/l" },
      { tex: "I", key: "iodineclock_I", unit: "mol/l" },
    ],
  },
});
