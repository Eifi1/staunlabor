/**
 * The text below the play of the boomerang that comes back: `BoomerangModel`, `BoomerangComputed`,
 * `BoomerangTrick`.
 *
 * Apart from `boomerang-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `boomerang-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./boomerang-views";
import { figures, type Throw } from "./simulate/boomerang";

/** The lift of a strip and of the whole turning cross. */
function LiftEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.boomerang.model.${key}`);
  const s = (key: string) => t(`experiments.boomerang.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\mathrm{d}F = \tfrac{1}{2}\,\rho\,C\,U^2\,\mathrm{d}A\,, \qquad U = V\sin\theta + \omega r`}
        reads={m("strip")}
        symbols={[
          { tex: String.raw`\mathrm{d}F`, meaning: s("dF"), unit: "N" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "C", meaning: s("C") },
          { tex: "U", meaning: s("U"), unit: "m/s" },
          { tex: String.raw`\mathrm{d}A`, meaning: s("dA"), unit: "m²" },
          { tex: "V", meaning: s("V"), unit: "m/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`F = \tfrac{1}{4}\,\rho\,\big(V^2 + a^2\omega^2\big)\,C\,\pi a^2\,, \qquad M = \tfrac{1}{4}\,\rho\,V a^2\omega\,C\,\pi a^2`}
        reads={m("disc")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "M", meaning: s("M"), unit: "N·m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{m("disc_numbers")}</p>
    </>
  );
}

/** The gyroscope's answer, the circle and the spin that flies it. */
function CircleEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.boomerang.model.${key}`);
  const s = (key: string) => t(`experiments.boomerang.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`M = J\,\omega\,\Omega\,, \qquad J = \tfrac{1}{3}\,m a^2`}
        reads={m("gyro")}
        symbols={[
          { tex: "J", meaning: s("J"), unit: "kg·m²" },
          { tex: String.raw`\Omega`, meaning: s("Omega"), unit: "rad/s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
        ]}
      />
      <Equation
        tex={String.raw`R = \frac{V}{\Omega} = \frac{4J}{\rho\,C\,\pi a^4}`}
        reads={m("circle")}
        symbols={[{ tex: "R", meaning: s("R"), unit: "m" }]}
      />
      <p>{m("circle_numbers")}</p>
      <Equation
        tex={String.raw`F = \frac{m V^2}{R} \ \Rightarrow\ a\,\omega = \sqrt{2}\,V`}
        reads={m("flick")}
        symbols={[{ tex: String.raw`a\,\omega`, meaning: s("tip"), unit: "m/s" }]}
      />
      <p>{m("flick_numbers")}</p>
      <p>{m("over")}</p>
    </>
  );
}

export function BoomerangModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.boomerang.model.intro")}</p>
      <LiftEquations />
      <CircleEquations />
    </>
  );
}

export function BoomerangComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.boomerang.computed.${key}`);
  const s = (key: string) => t(`experiments.boomerang.symbols.${key}`);
  return (
    <>
      <p>{c("intro")}</p>
      <Equation
        tex={String.raw`F = \rho\,\pi a^2\left[\frac{C\,(u^2 + a^2\omega^2)}{4} - \frac{S\,a\,\omega\,w}{3}\right]`}
        reads={c("incidence")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
          { tex: "S", meaning: s("S") },
        ]}
      />
      <Equation
        tex={String.raw`m\,\dot{\vec v} = F\,\vec n - D\,\vec e + m\,\vec g\,, \qquad J\,\omega\,\dot{\vec n} = -M\,\vec e + \varepsilon\,a\,F\,(\vec e \times \vec n)\,, \qquad J\,\dot\omega = -Q`}
        reads={c("system")}
        symbols={[
          { tex: String.raw`\vec v`, meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\vec n`, meaning: s("nn") },
          { tex: String.raw`\vec e`, meaning: s("e") },
          { tex: "D", meaning: s("D"), unit: "N" },
          { tex: String.raw`\vec g`, meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: "Q", meaning: s("Q"), unit: "N·m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BoomerangTrick({ start }: { start: Throw | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.boomerang.sweet.answer")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView shown={figures(start)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.boomerang.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.boomerang.sweet.circle")}</p>
      <p>{t("experiments.boomerang.sweet.needs")}</p>
    </>
  );
}
