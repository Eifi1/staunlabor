/**
 * The text below the cloud chamber's play: `CloudModel`, `CloudComputed`, `CloudTrick`.
 *
 * Apart from `cloud-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `cloud-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { TrickView, scientific } from "./cloud-views";
import { ANTOINE, descend, latentHeatJMol, type Descent } from "./simulate/cloud";

export function CloudModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cloud.model.${key}`);
  const s = (key: string) => t(`experiments.cloud.symbols.${key}`);
  // In TeX with a point, as every formula on the site writes its numbers.
  const [a, b, c] = ANTOINE;
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\bar N = J\,A\,t, \qquad \sigma_N = \sqrt{\bar N}, \qquad \Delta t = -\frac{\ln(1 - u)}{J\,A}`}
        reads={m("poisson")}
        symbols={[
          { tex: String.raw`\bar N`, meaning: s("N") },
          { tex: "J", meaning: s("J"), unit: "1/(cm²·min)" },
          { tex: "A", meaning: s("A"), unit: "cm²" },
          { tex: "t", meaning: s("t"), unit: "min" },
          { tex: String.raw`\sigma_N`, meaning: s("sigma") },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "min" },
          { tex: "u", meaning: s("u") },
        ]}
      />
      <Equation
        tex={String.raw`I(\theta) = I_v \cos^2\theta \quad\Rightarrow\quad \cos\theta = (1 - u)^{1/4}`}
        reads={m("zenith")}
        symbols={[
          { tex: String.raw`I(\theta)`, meaning: s("I"), unit: "1/(m²·s·sr)" },
          { tex: "I_v", meaning: s("Iv"), unit: "1/(m²·s·sr)" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("vapour_intro")}</p>
      <Equation
        tex={String.raw`T(z) = T_p + (T_d - T_p)\,\frac{z}{H}, \qquad p(z) = p_s(T_p) + \bigl(p_s(T_d) - p_s(T_p)\bigr)\frac{z}{H}, \qquad S = \frac{p(z)}{p_s\bigl(T(z)\bigr)}`}
        reads={m("vapour")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "°C" },
          { tex: "T_p, T_d", meaning: s("Tpd"), unit: "°C" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "p_s", meaning: s("ps"), unit: "Pa" },
          { tex: "S", meaning: s("S") },
        ]}
      />
      <Equation
        tex={String.raw`\log_{10}\frac{p_s}{\text{mmHg}} = A - \frac{B}{C + \vartheta}, \qquad A = ${a.toFixed(4)},\ B = ${b.toFixed(1)},\ C = ${c.toFixed(2)}`}
        reads={m("antoine")}
        symbols={[
          { tex: String.raw`\vartheta`, meaning: s("theta_c"), unit: "°C" },
          { tex: "A, B, C", meaning: s("ABC") },
        ]}
      />
      <p>{m("alphas_intro")}</p>
      <Equation
        tex={String.raw`E_\alpha = Q\,\frac{A_n - 4}{A_n}, \qquad R = 0.325\ \text{cm}\cdot\left(\frac{E_\alpha}{\text{MeV}}\right)^{3/2}\cdot\frac{T}{288.15\ \text{K}}`}
        reads={m("geiger")}
        symbols={[
          { tex: String.raw`E_\alpha`, meaning: s("Ea"), unit: "MeV" },
          { tex: "Q", meaning: s("Q"), unit: "MeV" },
          { tex: "A_n", meaning: s("An") },
          { tex: "R", meaning: s("R"), unit: "cm" },
          { tex: "T", meaning: s("TK"), unit: "K" },
        ]}
      />
      <p>{m("decay_intro")}</p>
      <Equation
        tex={String.raw`\frac{N}{N_0} = e^{-\tau'/\tau}, \qquad d\tau' = \frac{dt}{\gamma}, \qquad \gamma = \frac{E}{m c^2}, \qquad \beta\gamma = \sqrt{\gamma^2 - 1}`}
        reads={m("decay")}
        symbols={[
          { tex: "N/N_0", meaning: s("share") },
          { tex: String.raw`\tau'`, meaning: s("proper"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: "E", meaning: s("E"), unit: "MeV" },
          { tex: "mc^2", meaning: s("m"), unit: "MeV" },
          { tex: String.raw`\beta`, meaning: s("beta") },
        ]}
      />
      <Equation
        tex={String.raw`t = \frac{L\,(\beta\gamma_0 - \beta\gamma_1)}{(\gamma_0 - \gamma_1)\,c}, \qquad \tau' = \frac{L\,(\operatorname{arcosh}\gamma_0 - \operatorname{arcosh}\gamma_1)}{(\gamma_0 - \gamma_1)\,c}`}
        reads={m("closed")}
        symbols={[
          { tex: "t", meaning: s("lab"), unit: "s" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\gamma_0, \gamma_1`, meaning: s("g01") },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
    </>
  );
}

/** The standard state's temperature, where the curve's latent heat is checked against Wikipedia's. */
const STANDARD_C = 25;

export function CloudComputed() {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.cloud.computed.${key}`);
  const heat = formatNumber(latentHeatJMol(STANDARD_C) / 1000, 1, locale);
  const s = (key: string) => t(`experiments.cloud.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{d\gamma}{dx} = -\frac{k}{m c^2}, \qquad \frac{dt}{dx} = \frac{\gamma}{\beta\gamma\,c}, \qquad \frac{d\tau'}{dx} = \frac{1}{\beta\gamma\,c}`}
        reads={c("ode")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "k", meaning: s("k"), unit: "MeV/m" },
        ]}
      />
      <p>{c("heat")}</p>
      <Equation
        tex={String.raw`L_v = R\,T^2\,\frac{d \ln p_s}{dT} = R\,T^2 \ln 10\,\frac{B}{(C + \vartheta)^2}`}
        reads={t("experiments.cloud.computed.clapeyron", { heat })}
        symbols={[
          { tex: "L_v", meaning: s("Lv"), unit: "J/mol" },
          { tex: "R", meaning: s("gas"), unit: "J/(mol·K)" },
        ]}
      />
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CloudTrick({ descent }: { descent: Descent }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = descend(descent);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <>
      <p>{t("experiments.cloud.sweet.trick")}</p>
      <p>
        {t("experiments.cloud.sweet.numbers", {
          km: n(descent.production_m / 1000, 1),
          gev: n(descent.ground_mev / 1000, 2),
          lab: n(f.lab_s * 1e6, 1),
          proper: n(f.proper_s * 1e6, 2),
          share: n(f.survival * 100, 0),
          without: scientific(f.survival_without, locale),
        })}
      </p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView descent={descent} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.cloud.trick.caption")}</figcaption>
      </figure>
      <p>{t("experiments.cloud.sweet.frisch")}</p>
    </>
  );
}
