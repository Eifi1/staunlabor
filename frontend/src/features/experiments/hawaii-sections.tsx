/**
 * The text below the play of the island that drifts away: `HawaiiModel`,
 * `HawaiiComputed`, `HawaiiTrick`.
 *
 * Apart from `hawaii-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `hawaii-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SpeedsChart } from "./hawaii-views";
import type { Slide } from "./simulate/hawaii";

function useTexts() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.hawaii.model.${key}`),
    s: (key: string) => t(`experiments.hawaii.symbols.${key}`),
  };
}

/** From one island's age to the line through all of them, with its error. */
function LineEquations() {
  const { m, s } = useTexts();
  return (
    <>
      <Equation
        tex={String.raw`v = \frac{d}{a}`}
        reads={m("one")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "mm/a" },
          { tex: "d", meaning: s("d"), unit: "km" },
          { tex: "a", meaning: s("a"), unit: "Ma" },
        ]}
      />
      <Equation
        tex={String.raw`v = \frac{\sum (d_i - \bar d)^2}{\sum (d_i - \bar d)(a_i - \bar a)}`}
        reads={m("all")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "mm/a" },
          { tex: "d_i", meaning: s("di"), unit: "km" },
          { tex: "a_i", meaning: s("ai"), unit: "Ma" },
          { tex: String.raw`\bar d,\, \bar a`, meaning: s("mean") },
        ]}
      />
      <Equation
        tex={String.raw`\sigma_v = v\,\sqrt{\frac{1/r^2 - 1}{n - 2}}`}
        reads={m("error")}
        symbols={[
          { tex: String.raw`\sigma_v`, meaning: s("sigma"), unit: "mm/a" },
          { tex: "r", meaning: s("r") },
          { tex: "n", meaning: s("n") },
        ]}
      />
    </>
  );
}

export function HawaiiModel() {
  const { m, s } = useTexts();
  return (
    <>
      <p>{m("intro")}</p>
      <LineEquations />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`v = \sqrt{v_E^2 + v_N^2}`}
        reads={m("satellite")}
        symbols={[
          { tex: "v", meaning: s("v_ground"), unit: "mm/a" },
          { tex: "v_E", meaning: s("vE"), unit: "mm/a" },
          { tex: "v_N", meaning: s("vN"), unit: "mm/a" },
        ]}
      />
      <p>{m("differ")}</p>
      <p>{m("bend")}</p>
      <p>{m("sinking")}</p>
    </>
  );
}

export function HawaiiComputed() {
  const { t } = useTranslation();
  const { s } = useTexts();
  const c = (key: string) => t(`experiments.hawaii.computed.${key}`);
  return (
    <>
      <p>{c("data")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \vec p(a) &= D_1(\alpha_1)\,D_2(\alpha_2)\,\vec h \\ \alpha_1 &= \frac{v}{R}\,\min(a, a_K) \\ \alpha_2 &= \frac{v}{R}\,\max(a - a_K, 0) \end{aligned}`}
        reads={c("turning")}
        symbols={[
          { tex: String.raw`\vec p`, meaning: s("p") },
          { tex: "a", meaning: s("a"), unit: "Ma" },
          { tex: "D_1", meaning: s("D1") },
          { tex: "D_2", meaning: s("D2") },
          { tex: String.raw`\alpha_1,\, \alpha_2`, meaning: s("alpha"), unit: "rad" },
          { tex: "v", meaning: s("v"), unit: "mm/a" },
          { tex: "a_K", meaning: s("aK"), unit: "Ma" },
          { tex: "R", meaning: s("R"), unit: "km" },
          { tex: String.raw`\vec h`, meaning: s("h") },
        ]}
      />
      <Equation
        tex={String.raw`M = \sqrt{\frac{1}{n} \sum s_i^2}`}
        reads={c("miss")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "km" },
          { tex: "s_i", meaning: s("si"), unit: "km" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("search")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function HawaiiTrick({ slide }: { slide: Slide | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.hawaii.sweet.trick")}</p>
      <p>{t("experiments.hawaii.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SpeedsChart slide={slide} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.hawaii.speeds.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.hawaii.sweet.feet")}</p>
    </>
  );
}
