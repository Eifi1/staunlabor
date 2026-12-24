import { exhibitChecks } from "../check-types";
import cases from "./temperament.json";

export const CHECKS = exhibitChecks(cases, {
  comma: {
    tex: String.raw`\Delta = 1200\,\log_2 \frac{(3/2)^{12}}{2^7} = 1200\,\log_2 \frac{531441}{524288}`,
    symbols: [{ tex: String.raw`\Delta`, key: "temperament_miss", unit: "ct" }],
  },
  wolf: {
    tex: String.raw`\delta_{12} = 1200\,\log_2 \frac{2^7}{(\sqrt[4]{5})^{11} \cdot 3/2}`,
    symbols: [{ tex: String.raw`\delta_{12}`, key: "temperament_wolf", unit: "ct" }],
  },
  sharp_third: {
    tex: String.raw`\delta_3 = 1200\,\log_2 \frac{32/25}{5/4}`,
    symbols: [{ tex: String.raw`\delta_3`, key: "temperament_third", unit: "ct" }],
  },
  werckmeister: {
    tex: String.raw`\delta_3 = 1200\,\log_2\!\left(\frac{81/64}{5/4}\left(\frac{2^{19}}{3^{12}}\right)^{3/4}\right)`,
    symbols: [{ tex: String.raw`\delta_3`, key: "temperament_third", unit: "ct" }],
  },
  fifth_beats: {
    tex: String.raw`b_5 = |2 f_5 - 3 f_1| = |2 \cdot 391.9954 - 3 \cdot 261.6256|`,
    symbols: [
      { tex: "b_5", key: "temperament_b5", unit: "1/s" },
      { tex: "f_5", key: "temperament_f5", unit: "Hz" },
      { tex: "f_1", key: "temperament_f1", unit: "Hz" },
    ],
  },
  third_beats: {
    tex: String.raw`b_3 = |4 f_3 - 5 f_1| = |4 \cdot 329.6276 - 5 \cdot 261.6256|`,
    symbols: [
      { tex: "b_3", key: "temperament_b3", unit: "1/s" },
      { tex: "f_3", key: "temperament_f3", unit: "Hz" },
      { tex: "f_1", key: "temperament_f1", unit: "Hz" },
    ],
  },
});
