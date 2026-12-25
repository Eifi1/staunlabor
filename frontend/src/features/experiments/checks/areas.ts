import { exhibitChecks } from "../check-types";
import cases from "./areas.json";

export const CHECKS = exhibitChecks(cases, {
  nearest: {
    tex: String.raw`v_1 = \sqrt{\frac{GM}{a}\cdot\frac{1 + e}{1 - e}}`,
    symbols: [
      { tex: "v_1", key: "areas_v1", unit: "km/s" },
      { tex: "GM", key: "areas_GM", unit: "km³/s²" },
      { tex: "a", key: "areas_a", unit: "km" },
      { tex: "e", key: "areas_e" },
    ],
  },
  farthest: {
    tex: String.raw`v_2 = \sqrt{\frac{GM}{a}\cdot\frac{1 - e}{1 + e}}`,
    symbols: [
      { tex: "v_2", key: "areas_v2", unit: "km/s" },
      { tex: "GM", key: "areas_GM", unit: "km³/s²" },
      { tex: "a", key: "areas_a", unit: "km" },
      { tex: "e", key: "areas_e" },
    ],
  },
  millennium: {
    tex: String.raw`\frac{2\pi\,t}{T} = E - e\,\sin E\,, \qquad r = a\,(1 - e\cos E)`,
    symbols: [
      { tex: "r", key: "areas_r", unit: "au" },
      { tex: "t", key: "areas_t", unit: "d" },
      { tex: "T", key: "areas_T", unit: "d" },
      { tex: "E", key: "areas_E", unit: "rad" },
      { tex: "a", key: "areas_a", unit: "au" },
      { tex: "e", key: "areas_e" },
    ],
  },
  mercury: {
    tex: String.raw`v_1 = \sqrt{\frac{GM}{a}\cdot\frac{1 + e}{1 - e}}`,
    symbols: [
      { tex: "v_1", key: "areas_v1", unit: "km/s" },
      { tex: "GM", key: "areas_GM", unit: "km³/s²" },
      { tex: "a", key: "areas_a", unit: "km" },
      { tex: "e", key: "areas_e" },
    ],
  },
  winter: {
    tex: String.raw`t = \frac{T}{2\pi}\left[E - e\,\sin E\right]_{E_1}^{E_2}\,, \qquad \tan\frac{E}{2} = \sqrt{\frac{1 - e}{1 + e}}\,\tan\frac{\theta}{2}`,
    symbols: [
      { tex: "t", key: "areas_winter", unit: "d" },
      { tex: "T", key: "areas_T", unit: "d" },
      { tex: String.raw`E_1,\ E_2`, key: "areas_E12", unit: "rad" },
      { tex: String.raw`\theta`, key: "areas_theta", unit: "rad" },
      { tex: "e", key: "areas_e" },
    ],
  },
  piece: {
    tex: String.raw`A = \frac{\pi\,a^2\sqrt{1 - e^2}}{n}`,
    symbols: [
      { tex: "A", key: "areas_A", unit: "au²" },
      { tex: "a", key: "areas_a", unit: "au" },
      { tex: "e", key: "areas_e" },
      { tex: "n", key: "areas_n" },
    ],
  },
});
