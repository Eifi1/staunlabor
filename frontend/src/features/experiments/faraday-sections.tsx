/**
 * The text below the magnet that turns light's play: `FaradayModel`, `FaradayComputed`, `FaradayTrick`.
 *
 * Apart from `faraday-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `faraday-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickChart } from "./faraday-views";
import { figures, type Setup } from "./simulate/faraday";

const useWords = () => {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.faraday.model.${key}`),
    s: (key: string) => t(`experiments.faraday.symbols.${key}`),
  };
};

/** The turn along the field, and the coil's field summed over the sample. */
function TurnEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\beta = V \int_{-d/2}^{d/2} B(z)\,\mathrm{d}z \;\approx\; V\,B\,d`}
        reads={m("turn")}
        symbols={[
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "rad" },
          { tex: "V", meaning: s("V"), unit: "rad/(T·m)" },
          { tex: "B", meaning: s("B"), unit: "T" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <p>{m("coil_intro")}</p>
      <Equation
        tex={String.raw`B(z) = \frac{\mu_0 N I}{2l}\left(\frac{z + l/2}{\sqrt{R^2 + (z + l/2)^2}} - \frac{z - l/2}{\sqrt{R^2 + (z - l/2)^2}}\right) \;\to\; \frac{\mu_0 N I}{l}`}
        reads={m("field")}
        symbols={[
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "T·m/A" },
          { tex: "N", meaning: s("N") },
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\int_{-d/2}^{d/2} B\,\mathrm{d}z = \frac{\mu_0 N I}{l}\left(\sqrt{\left(\tfrac{l + d}{2}\right)^2 + R^2} - \sqrt{\left(\tfrac{l - d}{2}\right)^2 + R^2}\right) \;\xrightarrow{\,d \to \infty\,}\; \mu_0 N I`}
        reads={m("sum")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\mu_0 N I`, meaning: s("ampere"), unit: "T·m" },
        ]}
      />
      <p>{m("coil_numbers")}</p>
    </>
  );
}

/** The analyser, and how much each sample turns each colour. */
function LightEquations() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("malus_intro")}</p>
      <Equation
        tex={String.raw`\frac{I}{I_0} = \cos^2(\theta - \beta)`}
        reads={m("malus")}
        symbols={[
          { tex: "I/I_0", meaning: s("share") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("malus_numbers")}</p>
      <p>{m("verdet_intro")}</p>
      <Equation
        tex={String.raw`V(\lambda) = k\,\frac{3.98\ \mu\text{rad/A}}{\mu_0}\left(\frac{643.3\ \text{nm}}{\lambda}\right)^{2.1}, \qquad k = 1,\ 2.8,\ 6.0`}
        reads={m("water")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <Equation
        tex={String.raw`V(\lambda) = -\left(\frac{F\lambda_0^2}{\lambda^2 - \lambda_0^2} + G\right), \qquad F = 820.3,\ G = -6.2\ \text{rad/(T·m)},\ \lambda_0 = 239.3\ \text{nm}`}
        reads={m("garnet")}
        symbols={[
          { tex: "F, G", meaning: s("FG"), unit: "rad/(T·m)" },
          { tex: String.raw`\lambda_0`, meaning: s("lambda0"), unit: "nm" },
        ]}
      />
      <p>{m("verdet_numbers")}</p>
    </>
  );
}

/** There and back, and the two circular waves. */
function BackEquations() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("back_intro")}</p>
      <Equation
        tex={String.raw`\beta_2 = (\beta + \alpha) + (\beta - \alpha) = 2\beta`}
        reads={m("back")}
        symbols={[
          { tex: String.raw`\beta_2`, meaning: s("beta2"), unit: "rad" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
        ]}
      />
      <p>{m("back_numbers")}</p>
      <Equation
        tex={String.raw`\beta = \frac{\pi\,\Delta n\,d}{\lambda}`}
        reads={m("circular")}
        symbols={[{ tex: String.raw`\Delta n`, meaning: s("dn") }]}
      />
      <p>{m("circular_numbers")}</p>
    </>
  );
}

export function FaradayModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.faraday.model.intro")}</p>
      <TurnEquations />
      <LightEquations />
      <BackEquations />
    </>
  );
}

export function FaradayComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.faraday.computed.${key}`);
  const s = (key: string) => t(`experiments.faraday.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`Y(\theta) = \frac{\sum_\lambda w_\lambda \cos^2(\theta - \beta_\lambda)}{\sum_\lambda w_\lambda},\quad w_\lambda = S_\lambda\,\bar y_\lambda, \qquad \theta_\text{min} = 90^\circ + \tfrac{1}{2}\,\operatorname{atan2}\Big(\sum_\lambda w_\lambda \sin 2\beta_\lambda,\ \sum_\lambda w_\lambda \cos 2\beta_\lambda\Big)`}
        reads={c("white")}
        symbols={[
          { tex: "Y", meaning: s("Y") },
          { tex: String.raw`S_\lambda`, meaning: s("S") },
          { tex: String.raw`\bar y_\lambda`, meaning: s("ybar") },
          { tex: String.raw`\beta_\lambda`, meaning: s("betal"), unit: "rad" },
          { tex: String.raw`\theta_\text{min}`, meaning: s("thetamin"), unit: "°" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FaradayTrick({ setup }: { setup: Setup | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.faraday.sweet.trick")}</p>
      <p>{t("experiments.faraday.sweet.numbers")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickChart setup={setup} shown={figures(setup)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.faraday.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
