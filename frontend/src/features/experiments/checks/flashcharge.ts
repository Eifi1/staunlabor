import { exhibitChecks } from "../check-types";
import cases from "./flashcharge.json";

const ENERGY = { tex: "E", key: "flashcharge_E", unit: "J" };
const FARAD = { tex: "C", key: "flashcharge_C", unit: "F" };
const FULL_V = { tex: "U", key: "flashcharge_U", unit: "V" };
const TUBE = { tex: "R", key: "flashcharge_R", unit: "Ω" };

export const CHECKS = exhibitChecks(cases, {
  camera: { tex: String.raw`E = \tfrac{1}{2}\,C\,U^2`, symbols: [ENERGY, FARAD, FULL_V] },
  gun: { tex: String.raw`E = \tfrac{1}{2}\,C\,U^2`, symbols: [ENERGY, FARAD, FULL_V] },
  beacon: {
    tex: String.raw`t = \frac{C\,U^2}{2\,P_\text{in}}`,
    symbols: [
      { tex: "t", key: "flashcharge_t", unit: "s" },
      FARAD,
      FULL_V,
      { tex: String.raw`P_\text{in}`, key: "flashcharge_Pin", unit: "W" },
    ],
  },
  tenth: {
    tex: String.raw`t_{0.1} = \tfrac{1}{2}\,RC\,\ln 10`,
    symbols: [{ tex: "t_{0.1}", key: "flashcharge_t01", unit: "s" }, TUBE, FARAD],
  },
  early: {
    tex: String.raw`U_{1/2} = \frac{U}{\sqrt{2}}`,
    symbols: [{ tex: "U_{1/2}", key: "flashcharge_Uhalf", unit: "V" }, FULL_V],
  },
  sum: {
    tex: String.raw`\int_0^\infty\! \frac{U^2}{R}\,e^{-2t/RC}\,dt = \tfrac{1}{2}\,C\,U^2`,
    symbols: [{ tex: "t", key: "flashcharge_tflash", unit: "s" }, FULL_V, TUBE, FARAD],
  },
});
