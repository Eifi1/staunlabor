/**
 * The text below the play of the octave that melts together: `ConsonanceModel`, `ConsonanceComputed`,
 * `ConsonanceTrick`.
 *
 * Apart from `consonance-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `consonance-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ToneCurves } from "./consonance-views";
import { exhibitEntry } from "./exhibits";

/** The trick's lower note, Hz: the page's own at the start, whatever the reader has set since. */
const TRICK_HZ = 262;

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.consonance.${part}.${key}`),
    s: (key: string) => t(`experiments.consonance.symbols.${key}`),
  };
}

export function ConsonanceModel() {
  const { t } = useTranslation();
  const { m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} r &= e^{-3.51\,x} - e^{-5.75\,x} \\ x &= \frac{0.24\,\Delta f}{0.0207\,f + 18.96} \end{aligned}`}
        reads={m("grate")}
        symbols={[
          { tex: "r", meaning: s("r") },
          { tex: "x", meaning: s("x") },
          { tex: String.raw`\Delta f`, meaning: s("df"), unit: "Hz" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <p>{m("pure")}</p>
      <Equation
        tex={String.raw`\frac{f_\text{h}}{f_\text{l}} = \frac{p_n}{p_m}`}
        reads={m("meet")}
        symbols={[
          { tex: String.raw`f_\text{h}`, meaning: s("fh"), unit: "Hz" },
          { tex: String.raw`f_\text{l}`, meaning: s("fl"), unit: "Hz" },
          { tex: "p_n, p_m", meaning: s("p") },
          { tex: "n, m", meaning: s("nm") },
        ]}
      />
      <Equation
        tex={String.raw`c = 1200\,\log_2 \frac{f_\text{h}}{f_\text{l}}`}
        reads={m("cents")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "ct" },
          { tex: String.raw`f_\text{h}`, meaning: s("fh"), unit: "Hz" },
          { tex: String.raw`f_\text{l}`, meaning: s("fl"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`p_n = 2.1^{\,\log_2 n}`}
        reads={m("stretch")}
        symbols={[
          { tex: "p_n", meaning: s("p") },
          { tex: "n", meaning: s("nm") },
        ]}
      />
      <p>{m("limits")}</p>
      <p>{m("culture")}</p>
      <p>
        {m("links")} <TextLink href={exhibitEntry("beats").path}>{t("experiments.exhibits.beats.title")}</TextLink>
        {" · "}
        <TextLink href={exhibitEntry("timbre").path}>{t("experiments.exhibits.timbre.title")}</TextLink>
        {" · "}
        <TextLink href={exhibitEntry("temperament").path}>{t("experiments.exhibits.temperament.title")}</TextLink>
      </p>
    </>
  );
}

export function ConsonanceComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} R &= \sum_{i<j} \min(a_i, a_j)\; r(f_i, f_j) \\ a_n &= 0.88^{\,n-1} \end{aligned}`}
        reads={m("sum")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "r", meaning: s("r") },
          { tex: "f_i, f_j", meaning: s("fij"), unit: "Hz" },
          { tex: "a_i, a_j, a_n", meaning: s("a") },
          { tex: "n", meaning: s("nm") },
        ]}
      />
      <p>{m("curve")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function ConsonanceTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.consonance.sweet.octave")}</p>
      <p>{t("experiments.consonance.sweet.moved")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <ToneCurves lowerHz={TRICK_HZ} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.consonance.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.consonance.sweet.listeners")}</p>
    </>
  );
}
