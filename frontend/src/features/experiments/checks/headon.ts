import { exhibitChecks } from "../check-types";
import cases from "./headon.json";

const OWN = { tex: "m_1", key: "headon_m1", unit: "kg" };
const OTHER = { tex: "m_2", key: "headon_m2", unit: "kg" };
const FAST = { tex: "v_1", key: "headon_v1", unit: "km/h" };
const COMES = { tex: "v_2", key: "headon_v2", unit: "km/h" };
const CHANGE = { tex: String.raw`\Delta v_1`, key: "headon_dv1", unit: "km/h" };
/** The change of the reader's car, its numbers put in. */
const change = (numbers: string) =>
  String.raw`\begin{aligned} \Delta v_1 &= \frac{m_2\,(v_1 + v_2)}{m_1 + m_2} \\ &= ${numbers} \end{aligned}`;
const SYMBOLS = [CHANGE, OWN, OTHER, FAST, COMES];

export const CHECKS = exhibitChecks(cases, {
  forty: { tex: change(String.raw`\frac{1400 \cdot 80}{2800}`), symbols: SYMBOLS },
  truck: { tex: change(String.raw`\frac{12\,000 \cdot 100}{13\,800}`), symbols: SYMBOLS },
  small: { tex: change(String.raw`\frac{12\,000 \cdot 100}{12\,900}`), symbols: SYMBOLS },
  double: {
    tex: change(String.raw`\frac{2000 \cdot 80}{3000}`),
    symbols: [{ ...CHANGE, unit: "mph" }, OWN, OTHER, { ...FAST, unit: "mph" }, { ...COMES, unit: "mph" }],
  },
  parked: { tex: change(String.raw`\frac{1400 \cdot (100 + 0)}{2800}`), symbols: SYMBOLS },
  energy: {
    tex: String.raw`\begin{aligned} E &= \tfrac{1}{2}\,\mu\,(v_1 + v_2)^2 \\ &= \tfrac{1}{2} \cdot 700 \cdot \left(\frac{100}{3.6}\right)^2 \end{aligned}`,
    symbols: [
      { tex: "E", key: "headon_E", unit: "J" },
      { tex: String.raw`\mu`, key: "headon_mu", unit: "kg" },
      { ...FAST, unit: "m/s" },
      { ...COMES, unit: "m/s" },
    ],
  },
});
