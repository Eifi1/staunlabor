import { exhibitChecks } from "../check-types";
import cases from "./drum.json";

export const CHECKS = exhibitChecks(cases, {
  first_zero: {
    tex: String.raw`J_0(j_{01}) = \sum_{k=0}^{\infty} \frac{(-1)^k}{(k!)^2}\left(\frac{j_{01}}{2}\right)^{2k} = 0, \qquad j_{01} \approx 2.40483`,
    symbols: [
      { tex: "J_0", key: "drum_J0" },
      { tex: "j_{01}", key: "drum_j01" },
    ],
  },
  fundamental: {
    tex: String.raw`f_{01} = \frac{\omega_{01}}{2\pi} = \frac{\alpha_{01}\,c}{2\pi a}, \qquad c = \sqrt{\frac{T}{\sigma}} = \sqrt{\frac{400\ \text{N/m}}{0.25\ \text{kg/m}^2}} = 40\ \text{m/s}`,
    symbols: [
      { tex: "f_{01}", key: "drum_f01", unit: "Hz" },
      { tex: String.raw`\omega_{01}`, key: "drum_omega", unit: "1/s" },
      { tex: String.raw`\alpha_{01}`, key: "drum_alpha" },
      { tex: "c", key: "drum_c", unit: "m/s" },
      { tex: "a", key: "drum_a", unit: "m" },
      { tex: "T", key: "drum_T", unit: "N/m" },
      { tex: String.raw`\sigma`, key: "drum_sigma", unit: "kg/m²" },
    ],
  },
  ratio_11: {
    tex: String.raw`\frac{f_{11}}{f_{01}} = \frac{\alpha_{11}}{\alpha_{01}} = \frac{3.83171}{2.40483}`,
    symbols: [
      { tex: "f_{mn}", key: "drum_fmn", unit: "Hz" },
      { tex: String.raw`\alpha_{mn}`, key: "drum_alpha" },
    ],
  },
  ratio_02: {
    tex: String.raw`\frac{f_{02}}{f_{01}} = \frac{\alpha_{02}}{\alpha_{01}} = \frac{5.52008}{2.40483}`,
    symbols: [
      { tex: "f_{mn}", key: "drum_fmn", unit: "Hz" },
      { tex: String.raw`\alpha_{mn}`, key: "drum_alpha" },
    ],
  },
  nodal_ring: {
    tex: String.raw`J_0\!\left(\alpha_{02}\,\frac{r}{a}\right) = J_0(\alpha_{01}) = 0 \quad\Rightarrow\quad \frac{r}{a} = \frac{\alpha_{01}}{\alpha_{02}} = \frac{2.40483}{5.52008}`,
    symbols: [
      { tex: "J_0", key: "drum_J0" },
      { tex: String.raw`\alpha_{mn}`, key: "drum_alpha" },
      { tex: "r", key: "drum_r", unit: "m" },
      { tex: "a", key: "drum_a", unit: "m" },
    ],
  },
  strobe: {
    tex: String.raw`f' = \min_N \left|f_{21} + N f_s\right| = |217.9625 - 217|\ \text{Hz}, \qquad f_{21} = \frac{\alpha_{21}\,c}{2\pi a}`,
    symbols: [
      { tex: "f'", key: "drum_fseen", unit: "Hz" },
      { tex: "f_{21}", key: "drum_fmn", unit: "Hz" },
      { tex: "N", key: "drum_N" },
      { tex: "f_s", key: "drum_fs", unit: "Hz" },
      { tex: String.raw`\alpha_{21}`, key: "drum_alpha" },
    ],
  },
});
