/**
 * The text below the play of better, and yet worse: `SimpsonModel`, `SimpsonComputed`, `SimpsonTrick`.
 *
 * Apart from `simpson-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `simpson-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useChartHue } from "@/shared/state/palette-store";
import { exhibitEntry } from "./exhibits";
import { DepartmentView, MEN_HUE, WOMEN_HUE } from "./simpson-views";
import { admissions } from "./simulate/simpson";

/** One part of the page's words. */
function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.simpson.${part}.${key}`);
}

export function SimpsonModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("mean")}</p>
      <Equation
        tex={String.raw`p = (1 - s)\, p_\mathrm{e} + s\, p_\mathrm{h}`}
        reads={m("total")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "%" },
          { tex: String.raw`p_\mathrm{e}`, meaning: s("pe"), unit: "%" },
          { tex: String.raw`p_\mathrm{h}`, meaning: s("ph"), unit: "%" },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <p>{m("why")}</p>
      <p>{m("needs")}</p>
      <p>{m("stones")}</p>
      <p>{m("which")}</p>
      <p>{m("other_way")}</p>
      <p>{m("names")}</p>
      <p>
        {m("links")}{" "}
        <TextLink href={exhibitEntry("parrondo").path}>{t("experiments.exhibits.parrondo.title")}</TextLink>
        {", "}
        <TextLink href={exhibitEntry("regression").path}>{t("experiments.exhibits.regression.title")}</TextLink>
      </p>
    </>
  );
}

export function SimpsonComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`s^* = \frac{p_\mathrm{e,B} - p_\mathrm{A}}{p_\mathrm{e,B} - p_\mathrm{h,B}}`}
        reads={c("level")}
        symbols={[
          { tex: "s^*", meaning: s("level") },
          { tex: String.raw`p_\mathrm{A}`, meaning: s("pA"), unit: "%" },
          { tex: String.raw`p_\mathrm{e,B}`, meaning: s("peB"), unit: "%" },
          { tex: String.raw`p_\mathrm{h,B}`, meaning: s("phB"), unit: "%" },
        ]}
      />
      <p>{c("random")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: compare like with like, shown at Berkeley's six departments. */
export function SimpsonTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  const s = useWords("symbols");
  const hue = useChartHue();
  const shown = useMemo(() => admissions(), []);
  return (
    <>
      <p>{w("trick")}</p>
      <Equation
        tex={String.raw`p_\mathrm{same} = \frac{\sum_i n_i\, p_i}{\sum_i n_i}`}
        reads={w("same")}
        symbols={[
          { tex: String.raw`p_\mathrm{same}`, meaning: s("same"), unit: "%" },
          { tex: "p_i", meaning: s("pi"), unit: "%" },
          { tex: "n_i", meaning: s("ni") },
        ]}
      />
      <p>{w("berkeley")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2">
        <DepartmentView shown={shown} />
        <StaticLegend
          entries={[
            { key: "women", label: t("experiments.simpson.departments.women"), color: hue(WOMEN_HUE) },
            { key: "men", label: t("experiments.simpson.departments.men"), color: hue(MEN_HUE) },
          ]}
        />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.simpson.departments.caption")}
        </figcaption>
      </figure>
      <p>{w("result")}</p>
    </>
  );
}
