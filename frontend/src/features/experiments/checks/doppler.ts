import { exhibitChecks } from "../check-types";
import cases from "./doppler.json";

export const CHECKS = exhibitChecks(cases, {
  approach: {
    tex: String.raw`f = \frac{v_m + 0}{v_m - v_s}\,f_0, \qquad v_s = 0.7\,v_m \;\Rightarrow\; f = \frac{f_0}{0.3} = 3.33\,f_0`,
    symbols: [
      { tex: "f", key: "doppler_f", unit: "Hz" },
      { tex: "v_m", key: "doppler_vm", unit: "m/s" },
      { tex: "v_s", key: "doppler_vs", unit: "m/s" },
      { tex: "f_0", key: "doppler_f0", unit: "Hz" },
    ],
  },
  recede: {
    tex: String.raw`f = \frac{v_m - 0}{v_m + v_s}\,f_0, \qquad v_s = 0.7\,v_m \;\Rightarrow\; f = \frac{f_0}{1.7} = 0.59\,f_0`,
    symbols: [
      { tex: "f", key: "doppler_f", unit: "Hz" },
      { tex: "v_m", key: "doppler_vm", unit: "m/s" },
      { tex: "v_s", key: "doppler_vs", unit: "m/s" },
      { tex: "f_0", key: "doppler_f0", unit: "Hz" },
    ],
  },
  ratio: {
    tex: String.raw`\frac{f_+}{f_-} = \frac{f_0\,c/(c - v)}{f_0\,c/(c + v)} = \frac{c + v}{c - v}`,
    symbols: [
      { tex: "f_+", key: "doppler_f_coming", unit: "Hz" },
      { tex: "f_-", key: "doppler_f_going", unit: "Hz" },
      { tex: "f_0", key: "doppler_f0", unit: "Hz" },
      { tex: "c", key: "doppler_c", unit: "m/s" },
      { tex: "v", key: "doppler_v", unit: "m/s" },
    ],
  },
  perpendicular: {
    tex: String.raw`f = \frac{c}{c - v_{\mathrm{radial}}}\,f_0, \qquad v_{\mathrm{radial}} = v_s\cos\theta = v_s\cos 90^\circ = 0 \;\Rightarrow\; f = f_0`,
    symbols: [
      { tex: "f", key: "doppler_f", unit: "Hz" },
      { tex: "c", key: "doppler_c", unit: "m/s" },
      { tex: String.raw`v_{\mathrm{radial}}`, key: "doppler_v_radial", unit: "m/s" },
      { tex: "v_s", key: "doppler_vs", unit: "m/s" },
      { tex: String.raw`\theta`, key: "doppler_theta", unit: "°" },
      { tex: "f_0", key: "doppler_f0", unit: "Hz" },
    ],
  },
  cone: {
    tex: String.raw`\sin\alpha = \frac{c}{v} = \frac{1}{M}, \qquad M = 1.5 \;\Rightarrow\; \alpha = \arcsin\tfrac{1}{1.5}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "doppler_alpha", unit: "°" },
      { tex: "c", key: "doppler_c", unit: "m/s" },
      { tex: "v", key: "doppler_v", unit: "m/s" },
      { tex: "M", key: "doppler_M" },
    ],
  },
  boom: {
    tex: String.raw`t = \frac{d}{v\,\tan\alpha}, \qquad \sin\alpha = \frac{c}{v}`,
    symbols: [
      { tex: "t", key: "doppler_t", unit: "s" },
      { tex: "d", key: "doppler_d", unit: "m" },
      { tex: "v", key: "doppler_v", unit: "m/s" },
      { tex: String.raw`\alpha`, key: "doppler_alpha", unit: "°" },
      { tex: "c", key: "doppler_c", unit: "m/s" },
    ],
  },
});
