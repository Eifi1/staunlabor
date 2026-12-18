/**
 * The text below the pupil's play: `PupilModel`, `PupilComputed`, `PupilTrick`.
 *
 * Apart from `pupil-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `pupil-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TRICK_OBSERVER, TrickView } from "./pupil-views";
import { fit, span } from "./simulate/pupil";

export function PupilModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.pupil.model.${key}`);
  const s = (key: string) => t(`experiments.pupil.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`F = L\,a\,M(e), \qquad a = \pi\left(\frac{\theta}{2}\right)^2, \qquad M(1) = 0.1,\ M(2) = 1`}
        reads={m("flux")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "cd·°²/m²" },
          { tex: "L", meaning: s("L"), unit: "cd/m²" },
          { tex: "a", meaning: s("a"), unit: "°²" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "M(e)", meaning: s("M") },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("sd_intro")}</p>
      <Equation
        tex={String.raw`D_{SD}(F) = 7.75\ \text{mm} - 5.75\ \text{mm}\cdot\frac{(F/846)^{0.41}}{(F/846)^{0.41} + 2}`}
        reads={m("sd")}
        symbols={[
          { tex: "D_{SD}", meaning: s("Dsd"), unit: "mm" },
          { tex: "846", meaning: s("F846"), unit: "cd·°²/m²" },
        ]}
      />
      <p>{m("age_intro")}</p>
      <Equation
        tex={String.raw`D = D_{SD} + (y - y_0)\,\left(0.021323\ \tfrac{\text{mm}}{\text{a}} - 0.0095623\ \tfrac{1}{\text{a}}\cdot D_{SD}\right), \qquad y_0 = 28.58\ \text{a}`}
        reads={m("age")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "mm" },
          { tex: "y", meaning: s("y"), unit: "a" },
          { tex: "y_0", meaning: s("y0"), unit: "a" },
        ]}
      />
      <p>{m("both")}</p>
      <p>{m("troland_intro")}</p>
      <Equation
        tex={String.raw`T = L\cdot p, \qquad p = \frac{\pi\,D^2}{4}`}
        reads={m("troland")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "Td" },
          { tex: "p", meaning: s("p"), unit: "mm²" },
        ]}
      />
      <p>{m("decades_intro")}</p>
      <Equation
        tex={String.raw`\log_{10}\frac{L}{L_0} = \log_{10}\frac{p_0}{p} + \log_{10}\frac{T}{T_0}, \qquad L_0 = 10^{-4}\ \text{cd/m}^2`}
        reads={m("decades")}
        symbols={[
          { tex: "L_0", meaning: s("L0"), unit: "cd/m²" },
          { tex: "p_0", meaning: s("p0"), unit: "mm²" },
          { tex: "T_0", meaning: s("T0"), unit: "Td" },
        ]}
      />
    </>
  );
}

export function PupilComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.pupil.computed.${key}`);
  const s = (key: string) => t(`experiments.pupil.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\log_{10} T \approx s_T \log_{10} L + b_T, \qquad s_T = \frac{\sum_i (x_i - \bar x)(y_i - \bar y)}{\sum_i (x_i - \bar x)^2}, \qquad b_T = \bar y - s_T\,\bar x`}
        reads={c("fit")}
        symbols={[
          { tex: "s_T", meaning: s("sT") },
          { tex: "b_T", meaning: s("bT") },
          { tex: String.raw`x_i, y_i`, meaning: s("xy") },
          { tex: String.raw`\bar x, \bar y`, meaning: s("means") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function PupilTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.pupil.sweet.trick")}</p>
      <p>{t("experiments.pupil.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView span={span(TRICK_OBSERVER)} line={fit(TRICK_OBSERVER)} />
        <figcaption className="text-center text-caption text-muted">{t("experiments.pupil.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
