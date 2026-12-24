import { exhibitChecks } from "../check-types";
import cases from "./massspec.json";

export const CHECKS = exhibitChecks(cases, {
  sodium: {
    tex: String.raw`m = \frac{q\,B^2 d^2}{8\,U}`,
    symbols: [
      { tex: "m", key: "massspec_m", unit: "kg" },
      { tex: "q", key: "massspec_q", unit: "C" },
      { tex: "B", key: "massspec_B", unit: "T" },
      { tex: "d", key: "massspec_d", unit: "m" },
      { tex: "U", key: "massspec_U", unit: "V" },
    ],
  },
  slit: {
    tex: String.raw`\frac{m}{\Delta m} = \frac{d}{2\,s}`,
    symbols: [
      { tex: "m", key: "massspec_m", unit: "kg" },
      { tex: String.raw`\Delta m`, key: "massspec_dm", unit: "kg" },
      { tex: "d", key: "massspec_d", unit: "m" },
      { tex: "s", key: "massspec_s", unit: "m" },
    ],
  },
  gap: {
    tex: String.raw`\Delta d = \frac{2}{B}\left(\sqrt{\frac{2\,m_{22}\,U}{q}} - \sqrt{\frac{2\,m_{20}\,U}{q}}\right)`,
    symbols: [
      { tex: String.raw`\Delta d`, key: "massspec_gap", unit: "m" },
      { tex: "B", key: "massspec_B", unit: "T" },
      { tex: "m_{20}", key: "massspec_m1", unit: "kg" },
      { tex: "m_{22}", key: "massspec_m2", unit: "kg" },
      { tex: "U", key: "massspec_U", unit: "V" },
      { tex: "q", key: "massspec_q", unit: "C" },
    ],
  },
  neon: {
    tex: String.raw`\bar m = \sum_i a_i\,m_i`,
    symbols: [
      { tex: String.raw`\bar m`, key: "massspec_mean", unit: "u" },
      { tex: "a_i", key: "massspec_a" },
      { tex: "m_i", key: "massspec_mi", unit: "u" },
    ],
  },
  chlorine: {
    tex: String.raw`\bar m = \sum_i a_i\,m_i`,
    symbols: [
      { tex: String.raw`\bar m`, key: "massspec_mean", unit: "u" },
      { tex: "a_i", key: "massspec_a" },
      { tex: "m_i", key: "massspec_mi", unit: "u" },
    ],
  },
  tube: {
    tex: String.raw`t = L\,\sqrt{\frac{m}{2\,q\,U}}`,
    symbols: [
      { tex: "t", key: "massspec_t", unit: "s" },
      { tex: "L", key: "massspec_L", unit: "m" },
      { tex: "m", key: "massspec_m", unit: "kg" },
      { tex: "q", key: "massspec_q", unit: "C" },
      { tex: "U", key: "massspec_U", unit: "V" },
    ],
  },
});
