import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./oberth.json";

const SPEED: CheckSymbol = { tex: "v", key: "oberth_v", unit: "km/s" };
const PUSH: CheckSymbol = { tex: String.raw`\Delta v`, key: "oberth_dv", unit: "km/s" };
const GM: CheckSymbol = { tex: "GM", key: "oberth_GM", unit: "km³/s²" };
const CLOSEST: CheckSymbol = { tex: "q", key: "oberth_q", unit: "km" };

export const CHECKS = exhibitChecks(cases, {
  jupiter: {
    tex: String.raw`v_\infty = \Delta v \sqrt{1 + \frac{2\,v}{\Delta v}}`,
    symbols: [{ tex: String.raw`v_\infty`, key: "oberth_vinf", unit: "km/s" }, PUSH, SPEED],
  },
  escape: {
    tex: String.raw`v = \sqrt{\frac{2\,GM}{q}}`,
    symbols: [SPEED, GM, CLOSEST],
  },
  climbed: {
    tex: String.raw`\begin{gathered} A = \frac32 \sqrt{\frac{GM}{2\,q^3}}\;t \\ B = \sqrt[3]{A + \sqrt{A^2 + 1}} \\ \nu = 2 \arctan\left(B - \tfrac1B\right) \\ r = \frac{2\,q}{1 + \cos\nu} \end{gathered}`,
    symbols: [
      { tex: "r", key: "oberth_r", unit: "km" },
      { tex: "A, B", key: "oberth_AB" },
      { tex: String.raw`\nu`, key: "oberth_nu", unit: "rad" },
      { tex: "t", key: "oberth_t", unit: "s" },
      GM,
      CLOSEST,
    ],
  },
  gain: {
    tex: String.raw`\Delta E = v\,\Delta v + \tfrac12\,\Delta v^2`,
    symbols: [{ tex: String.raw`\Delta E`, key: "oberth_dE", unit: "MJ/kg" }, SPEED, PUSH],
  },
  gas: {
    tex: String.raw`\begin{aligned} E_\text{gas} &= \int_0^{\Delta v} \tfrac12\bigl[(v + w - u)^2 \\ &\qquad - v^2\bigr] \cdot e^{(\Delta v - w)/u}\,\frac{dw}{u} \end{aligned}`,
    symbols: [
      { tex: String.raw`E_\text{gas}`, key: "oberth_Egas", unit: "MJ/kg" },
      SPEED,
      PUSH,
      { tex: "w", key: "oberth_w", unit: "km/s" },
      { tex: "u", key: "oberth_u", unit: "km/s" },
    ],
  },
  ahead: {
    tex: String.raw`\ddot{\vec r} = -\frac{GM}{r^3}\,\vec r`,
    symbols: [
      { tex: String.raw`\vec r`, key: "oberth_place", unit: "km" },
      { tex: "r", key: "oberth_r", unit: "km" },
      GM,
    ],
  },
});
