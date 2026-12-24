import { exhibitChecks } from "../check-types";
import cases from "./shepard.json";

export const CHECKS = exhibitChecks(cases, {
  octaves: {
    tex: String.raw`\frac{f_{k+1}}{f_k} = 2`,
    symbols: [
      { tex: "f_k", key: "shepard_fk", unit: "Hz" },
      { tex: "f_{k+1}", key: "shepard_fk1", unit: "Hz" },
    ],
  },
  semitone: {
    tex: String.raw`\frac{f'}{f} = 2^{1/12} \approx 1.0595`,
    symbols: [
      { tex: "f", key: "shepard_f_c", unit: "Hz" },
      { tex: "f'", key: "shepard_f_cs", unit: "Hz" },
    ],
  },
  cycle: {
    tex: String.raw`\{(f_k, W_k)\}_{s + 12} = \{(f_k, W_k)\}_{s}`,
    symbols: [
      { tex: "f_k", key: "shepard_fk", unit: "Hz" },
      { tex: "W_k", key: "shepard_wk" },
      { tex: "s", key: "shepard_s" },
    ],
  },
  weights: {
    tex: String.raw`W = \tfrac12\left(1 + \cos\frac{\pi\,d}{D}\right), \qquad d = -12, \quad D = 36`,
    symbols: [
      { tex: "W", key: "shepard_W" },
      { tex: "d", key: "shepard_d" },
      { tex: "D", key: "shepard_D" },
    ],
  },
  middle: {
    tex: String.raw`W_{F\sharp 4} = W_{F\sharp 5} = \tfrac12\left(1 + \cos\frac{\pi \cdot 6}{12}\right) = \tfrac12`,
    symbols: [
      { tex: String.raw`W_{F\sharp 4}`, key: "shepard_W_fs4" },
      { tex: String.raw`W_{F\sharp 5}`, key: "shepard_W_fs5" },
    ],
  },
  half_octave: {
    tex: String.raw`\log_2 \bar f = \frac{\sum_k W_k \log_2 f_k}{\sum_k W_k}, \qquad \bar f_{F\sharp} = \bar f_{C} = f_p`,
    symbols: [
      { tex: String.raw`\bar f`, key: "shepard_fbar", unit: "Hz" },
      { tex: "W_k", key: "shepard_wk" },
      { tex: "f_k", key: "shepard_fk", unit: "Hz" },
      { tex: "f_p", key: "shepard_fp", unit: "Hz" },
    ],
  },
});
