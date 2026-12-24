/**
 * The text below the sampling page's play: `SamplingModel`, `SamplingComputed`, `SamplingTrick`.
 *
 * Apart from `sampling-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `sampling-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { SameView } from "./sampling-views";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.sampling.${part}.${key}`),
    s: (key: string) => t(`experiments.sampling.symbols.${key}`),
  };
}

/** Other exhibits this one leans on: the same fold with a wheel and with lines, and two ways to need fewer numbers. */
const NEAR: readonly Exhibit[] = ["strobe", "moire", "masking", "pixels"];

export function SamplingModel() {
  const { t } = useTranslation();
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\cos\frac{2\pi f n}{f_s} = \cos\frac{2\pi\,(f - N f_s)\,n}{f_s}`}
        reads={m("same")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "f_s", meaning: s("fs"), unit: "Hz" },
          { tex: "n", meaning: s("n") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <Equation
        tex={String.raw`f_r = \min_N \left|\, f - N f_s \right|`}
        reads={m("fold")}
        symbols={[
          { tex: "f_r", meaning: s("fr"), unit: "Hz" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "f_s", meaning: s("fs"), unit: "Hz" },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <Equation
        tex={String.raw`f < \frac{f_s}{2}`}
        reads={m("limit")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "f_s", meaning: s("fs"), unit: "Hz" },
        ]}
      />
      <p>{m("music")}</p>
      <p>{m("disc")}</p>
      <Equation
        tex={String.raw`\Delta = \frac{2}{2^{Q}}, \qquad L \approx 6.02\,Q + 1.76`}
        reads={m("bits")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("step") },
          { tex: "Q", meaning: s("Q"), unit: "bit" },
          { tex: "L", meaning: s("L"), unit: "dB" },
        ]}
      />
      <p>{m("rounding")}</p>
      <p>
        {m("links")}{" "}
        {NEAR.map((exhibit, i) => (
          <span key={exhibit}>
            {i > 0 && " · "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </span>
        ))}
      </p>
    </>
  );
}

export function SamplingComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`x(t) = \sum_n x_n\,\frac{\sin \pi (f_s t - n)}{\pi (f_s t - n)}`}
        reads={m("sinc")}
        symbols={[
          { tex: "x(t)", meaning: s("x") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "x_n", meaning: s("xn") },
          { tex: "n", meaning: s("n") },
          { tex: "f_s", meaning: s("fs"), unit: "Hz" },
        ]}
      />
      <p>{m("solved")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function SamplingTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.sampling.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-3xl space-y-1" data-no-dock>
        <SameView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.sampling.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.sampling.sweet.answer")}</p>
    </>
  );
}
