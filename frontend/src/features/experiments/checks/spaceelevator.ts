import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./spaceelevator.json";

const RHO: CheckSymbol = { tex: String.raw`\varrho`, key: "spaceelevator_rho", unit: "kg/m³" };
const T: CheckSymbol = { tex: "T", key: "spaceelevator_T", unit: "Pa" };
const GM: CheckSymbol = { tex: "GM", key: "spaceelevator_GM", unit: "m³/s²" };
const R: CheckSymbol = { tex: "R", key: "spaceelevator_R", unit: "m" };
const RG: CheckSymbol = { tex: "r_g", key: "spaceelevator_rg", unit: "m" };
const RE: CheckSymbol = { tex: "r_e", key: "spaceelevator_re", unit: "m" };
const OMEGA: CheckSymbol = { tex: String.raw`\omega`, key: "spaceelevator_omega", unit: "1/s" };
const A: CheckSymbol = { tex: "A", key: "spaceelevator_A", unit: "m²" };

export const CHECKS = exhibitChecks(cases, {
  steel: {
    tex: String.raw`\begin{aligned} \frac{A_g}{A_0} &= e^{\,\varrho\,W/T}, \\ W &= GM\left(\frac{1}{R} - \frac{3}{2 r_g} + \frac{R^2}{2 r_g^3}\right) \end{aligned}`,
    symbols: [
      { tex: "A_g", key: "spaceelevator_Ag", unit: "m²" },
      { tex: "A_0", key: "spaceelevator_A0", unit: "m²" },
      { tex: "W", key: "spaceelevator_W", unit: "J/kg" },
      RHO,
      T,
      GM,
      R,
      RG,
    ],
  },
  even: {
    tex: String.raw`\sigma = GM\,\varrho\left(\frac{1}{R} - \frac{3}{2 r_g} + \frac{R^2}{2 r_g^3}\right)`,
    symbols: [{ tex: String.raw`\sigma`, key: "spaceelevator_sigma", unit: "Pa" }, GM, RHO, R, RG],
  },
  cable: {
    tex: String.raw`M = \varrho \int_R^{r_e} A(r)\,\mathrm{d}r`,
    symbols: [{ tex: "M", key: "spaceelevator_M", unit: "kg" }, RHO, A, R, RE],
  },
  counter: {
    tex: String.raw`\frac{GM\,m_c}{r_e^2} + A(r_e)\,T = m_c\,\omega^2 r_e`,
    symbols: [{ tex: "m_c", key: "spaceelevator_mc", unit: "kg" }, GM, RE, A, T, OMEGA],
  },
  hanging: {
    tex: String.raw`T = \varrho \int_R^{R+h}\left(\frac{GM}{r^2} - \omega^2 r\right)\mathrm{d}r`,
    symbols: [T, RHO, { tex: "h", key: "spaceelevator_h", unit: "m" }, R, GM, OMEGA],
  },
  cabin: {
    tex: String.raw`\begin{gathered} \frac{a(R+h)}{a(R)} \\ a(r) = \frac{GM}{r^2} - \omega^2 r \end{gathered}`,
    symbols: [
      { tex: "a", key: "spaceelevator_a", unit: "m/s²" },
      { tex: "h", key: "spaceelevator_h", unit: "m" },
      R,
      GM,
      OMEGA,
    ],
  },
});
