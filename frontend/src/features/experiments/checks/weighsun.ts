import { exhibitChecks } from "../check-types";
import cases from "./weighsun.json";

const M = { tex: "M", key: "weighsun_M", unit: "kg" };
const A = { tex: "a", key: "weighsun_a", unit: "m" };
const T = { tex: "T", key: "weighsun_T", unit: "s" };
const G = { tex: "G", key: "weighsun_G", unit: "m³/(kg·s²)" };
const LIGHTER = { tex: "m", key: "weighsun_m", unit: "kg" };

export const CHECKS = exhibitChecks(cases, {
  sun: {
    tex: String.raw`\begin{gathered} M = \frac{4\pi^2\,a^3}{G\,T^2} \\ a = 149.598\cdot 10^9\ \text{m} \\ T = 365.256\ \text{d} \end{gathered}`,
    symbols: [M, A, T, G],
  },
  jupiter: {
    tex: String.raw`\begin{gathered} M = \frac{4\pi^2\,a^3}{G\,T^2} \\ a = 421.8\cdot 10^6\ \text{m} \\ T = 1.769138\ \text{d} \end{gathered}`,
    symbols: [M, A, T, G],
  },
  double: {
    tex: String.raw`\begin{gathered} M + m = \frac{4\pi^2\,a^3}{G\,T^2} \\ a = 23.299\ \text{au} \\ T = 79.762\cdot 365.25\ \text{d} \end{gathered}`,
    symbols: [M, LIGHTER, A, T, G],
  },
  hole: {
    tex: String.raw`\begin{gathered} M = \frac{4\pi^2\,a^3}{G\,T^2} \\ a = 1031.3\ \text{au} \\ T = 16.0455\cdot 365.25\ \text{d} \end{gathered}`,
    symbols: [M, A, T, G],
  },
  half: {
    tex: String.raw`\frac{M'}{M} = \left(\frac{a'}{a}\right)^3 = \left(\frac{1}{2}\right)^3 = \frac{1}{8}`,
    symbols: [{ tex: "M'", key: "weighsun_M2", unit: "kg" }, M, { tex: "a'", key: "weighsun_a2", unit: "m" }, A],
  },
  lighter: {
    tex: String.raw`\frac{T_P}{T} = \sqrt{\frac{M}{M_P}} = \sqrt{2}`,
    symbols: [{ tex: "T_P", key: "weighsun_TP", unit: "s" }, T, M, { tex: "M_P", key: "weighsun_MP", unit: "kg" }],
  },
});
