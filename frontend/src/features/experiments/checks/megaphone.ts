import { exhibitChecks } from "../check-types";
import cases from "./megaphone.json";

const OUT = { tex: String.raw`\tau`, key: "megaphone_out" };
const LOAD = { tex: "z", key: "megaphone_load" };
const WIDE = { tex: "z_2", key: "megaphone_wide" };
const WAVE_NUMBER = { tex: "k", key: "megaphone_wave_number", unit: "1/m" };
const MOUTH = { tex: "a", key: "megaphone_mouth", unit: "m" };
const OPENING = { tex: "b", key: "megaphone_opening", unit: "m" };
const LENGTH = { tex: "L", key: "megaphone_length", unit: "m" };
const BESSEL = { tex: "J_1", key: "megaphone_bessel" };
const STRUVE = { tex: String.raw`H_1`, key: "megaphone_struve" };
const TIP = { tex: "h", key: "megaphone_tip", unit: "m" };
const FAR = { tex: "l", key: "megaphone_far", unit: "m" };
const FLARE = { tex: "m", key: "megaphone_flare", unit: "1/m" };
const BETA = { tex: String.raw`\beta`, key: "megaphone_beta", unit: "1/m" };
const THETA = { tex: String.raw`\theta`, key: "megaphone_theta", unit: "rad" };
const SOUND = { tex: "c", key: "megaphone_sound", unit: "m/s" };

const SHARE = String.raw`\tau = 1 - \left|\frac{z - 1}{z + 1}\right|^2`;

export const CHECKS = exhibitChecks(cases, {
  bare: {
    tex: String.raw`\begin{gathered} ${SHARE} \\[4pt] z = 1 - \frac{J_1(2ka)}{ka} + \mathrm{i}\,\frac{H_1(2ka)}{ka} \end{gathered}`,
    symbols: [OUT, LOAD, WAVE_NUMBER, MOUTH, BESSEL, STRUVE],
  },
  cone: {
    tex: String.raw`\begin{gathered} ${SHARE}, \quad z = \mathrm{i}k\,\frac{N}{D} \\[4pt] N = z_2 k h l \cos kL \\ {} + (\mathrm{i}k h l - z_2 h) \sin kL \\[4pt] D = [\mathrm{i}k l \\ {} - z_2 (1 + k^2 h l)] \sin kL \\ {} + (\mathrm{i}k^2 h l + z_2 k L) \cos kL \end{gathered}`,
    symbols: [OUT, LOAD, WIDE, WAVE_NUMBER, TIP, FAR, LENGTH],
  },
  flared: {
    tex: String.raw`\begin{gathered} ${SHARE}, \quad z = \frac{N}{D} \\[4pt] N = z_2 \cos(\beta L + \theta) + \mathrm{i} \sin \beta L \\[2pt] D = \cos(\beta L - \theta) + \mathrm{i} z_2 \sin \beta L \\[4pt] \beta = \sqrt{k^2 - \tfrac{m^2}{4}}, \quad \tan\theta = \frac{m}{2\beta} \end{gathered}`,
    symbols: [OUT, LOAD, WIDE, BETA, THETA, FLARE, WAVE_NUMBER, LENGTH],
  },
  cutoff: {
    tex: String.raw`f_c = \frac{m c}{4\pi}, \quad m = \frac{2}{L} \ln\frac{b}{a}`,
    symbols: [{ tex: "f_c", key: "megaphone_cutoff", unit: "Hz" }, FLARE, SOUND, LENGTH, OPENING, MOUTH],
  },
  rim: {
    tex: String.raw`f_r = \frac{c}{2\pi b}`,
    symbols: [{ tex: "f_r", key: "megaphone_rim", unit: "Hz" }, SOUND, OPENING],
  },
  edge: {
    tex: String.raw`J_1(k b \sin\alpha) = 0`,
    symbols: [{ tex: String.raw`\alpha`, key: "megaphone_angle", unit: "°" }, BESSEL, WAVE_NUMBER, OPENING],
  },
});
