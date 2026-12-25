import { exhibitChecks } from "../check-types";
import cases from "./franckhertz.json";

const E1 = { tex: "E_1", key: "franckhertz_E1", unit: "J" };
const CHARGE = { tex: "e", key: "franckhertz_e", unit: "C" };
const U = { tex: "U", key: "franckhertz_U", unit: "V" };
const L = { tex: "L", key: "franckhertz_L", unit: "mm" };

export const CHECKS = exhibitChecks(cases, {
  first: {
    tex: String.raw`U_1 = \frac{E_1}{e}`,
    symbols: [{ tex: "U_1", key: "franckhertz_U1", unit: "V" }, E1, CHARGE],
  },
  spacing: {
    tex: String.raw`\Delta U = \frac{U_{12} - U_4}{8}`,
    symbols: [
      { tex: String.raw`\Delta U`, key: "franckhertz_dU", unit: "V" },
      { tex: String.raw`U_4,\, U_{12}`, key: "franckhertz_U412", unit: "V" },
    ],
  },
  light: {
    tex: String.raw`\lambda = \frac{h\,c}{E_1}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "franckhertz_lambda", unit: "m" },
      { tex: "h", key: "franckhertz_h", unit: "J·s" },
      { tex: "c", key: "franckhertz_c", unit: "m/s" },
      E1,
    ],
  },
  speed: {
    tex: String.raw`v = \sqrt{\frac{2\,E_1}{m}}`,
    symbols: [{ tex: "v", key: "franckhertz_v", unit: "m/s" }, E1, { tex: "m", key: "franckhertz_m", unit: "kg" }],
  },
  neon: {
    tex: String.raw`x_1 = \frac{E_1}{e\,U}\,L`,
    symbols: [{ tex: "x_1", key: "franckhertz_x1", unit: "mm" }, E1, CHARGE, U, L],
  },
  share: {
    tex: String.raw`\begin{gathered} P = q\left(1 - \frac{V}{U}\right) \\ {} + (1 - q)\left(1 - \frac{e\,V}{r}\right) \\ q = \exp\!\left(-\frac{r\,L}{e\,U\,\ell}\right) \\ r = e\,U - E_1 \end{gathered}`,
    symbols: [
      { tex: "P", key: "franckhertz_P" },
      { tex: "q", key: "franckhertz_q0" },
      { tex: "V", key: "franckhertz_V", unit: "V" },
      U,
      { tex: "r", key: "franckhertz_r", unit: "J" },
      { tex: String.raw`\ell`, key: "franckhertz_ell", unit: "mm" },
      L,
      E1,
      CHARGE,
    ],
  },
});
