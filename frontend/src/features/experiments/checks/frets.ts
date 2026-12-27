import { exhibitChecks } from "../check-types";
import cases from "./frets.json";

const P = { tex: "p", key: "frets_p" };
const X12 = { tex: "x_{12}", key: "frets_x12", unit: "mm" };
const L0 = { tex: "L_0", key: "frets_L0", unit: "mm" };
const L19 = { tex: "L_{19}", key: "frets_L19", unit: "mm" };
const C = { tex: "c", key: "frets_c", unit: "mm" };
const M12 = { tex: "m_{12}", key: "frets_m12", unit: "ct" };

export const CHECKS = exhibitChecks(cases, {
  part: { tex: String.raw`p = \frac{1}{1 - 2^{-1/12}}`, symbols: [P] },
  eighteen: { tex: String.raw`x_{12} = L_0 \left(1 - \left(\tfrac{17}{18}\right)^{12}\right)`, symbols: [X12, L0] },
  third: { tex: String.raw`L_{19} \approx \tfrac{1}{3}\,L_0`, symbols: [L19, L0] },
  thin: { tex: String.raw`m_{12}(c) = 0`, symbols: [C, M12] },
  thick: { tex: String.raw`m_{12}(c) = 0`, symbols: [C, M12] },
  flat: { tex: String.raw`m_{12} = 12 \cdot 1200 \log_2 \tfrac{18}{17} - 1200`, symbols: [M12] },
});
