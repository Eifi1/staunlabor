/**
 * The text below the play of "The first number pulls": `FirstnumberModel`, `FirstnumberComputed`, `FirstnumberTrick`.
 *
 * Apart from `firstnumber-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `firstnumber-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { StaticLegend, TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { exhibitEntry } from "./exhibits";
import { HIGH_HUE, LOW_HUE, LineView, NUMBER_HUE, OWN_HUE } from "./firstnumber-views";
import { DIE, OWN_MIDDLE, WHEEL, type Groups, type Setup } from "./simulate/firstnumber";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string, values?: Record<string, string>) => t(`experiments.firstnumber.${part}.${key}`, values);
}

/** The figures of the two experiments the text tells of, as the page writes numbers. */
function useStudies(): Record<string, string> {
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const [low, high, saidLow, saidHigh] = WHEEL;
  return {
    low: n(low),
    high: n(high),
    said_low: n(saidLow),
    said_high: n(saidHigh),
    pull: n((100 * (saidHigh - saidLow)) / (high - low)),
    own: n(OWN_MIDDLE),
    people: n(DIE[0]),
    cents: n(100 * DIE[1], 1),
    error: n(100 * DIE[2], 1),
  };
}

export function FirstnumberModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const studies = useStudies();
  const own = { tex: "x", meaning: s("x") };
  const number = { tex: "z", meaning: s("z") };
  const answer = { tex: "y", meaning: s("y") };
  const pull = { tex: "w", meaning: s("w") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation tex="y = x + w\,(z - x)" reads={m("answer")} symbols={[answer, own, pull, number]} />
      <Equation
        tex={String.raw`w = \frac{m_h - m_t}{z_h - z_t}`}
        reads={m("index", studies)}
        symbols={[
          pull,
          { tex: String.raw`m_t,\ m_h`, meaning: s("m") },
          { tex: String.raw`z_t,\ z_h`, meaning: s("zz") },
        ]}
      />
      <Equation
        tex={String.raw`w = \frac{\sum_i (y_i - x_i)(z_i - x_i)}{\sum_i (z_i - x_i)^2}`}
        reads={m("own")}
        symbols={[
          pull,
          { tex: String.raw`x_i,\ y_i`, meaning: s("xy") },
          { tex: "z_i", meaning: s("zi") },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <p>{m("students")}</p>
      <p>{m("causes")}</p>
      <p>{m("die", studies)}</p>
      <p>
        {m("guess_link")} <TextLink href={exhibitEntry("guess").path}>{t("experiments.exhibits.guess.title")}</TextLink>
      </p>
      <p>
        {m("weight_link")}{" "}
        <TextLink href={exhibitEntry("sizeweight").path}>{t("experiments.exhibits.sizeweight.title")}</TextLink>
      </p>
    </>
  );
}

export function FirstnumberComputed() {
  const c = useWords("computed");
  const studies = useStudies();
  return (
    <>
      <p>{c("drawn")}</p>
      <p>{c("people", studies)}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** Why two groups show what one answer cannot: the line through their medians, its slope the pull. */
export function FirstnumberTrick({ found, setup }: { found: Groups; setup: Setup }) {
  const w = useWords("sweet");
  const hue = useChartHue();
  const studies = useStudies();
  const dot = (key: string, colour: number) => ({
    key,
    label: w(`legend.${key}`),
    color: hue(colour),
    marker: "dot" as const,
  });
  return (
    <>
      <p>{w("answer", studies)}</p>
      <figure className="mx-auto w-full max-w-md space-y-1">
        <LineView setup={setup} found={found} />
        <StaticLegend
          entries={[
            dot("low", LOW_HUE),
            dot("high", HIGH_HUE),
            { ...dot("taken", NUMBER_HUE), marker: "stroke" as const, dash: "6 4" },
            ...(found.unprompted === null ? [] : [dot("own", OWN_HUE)]),
          ]}
        />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("slope")}</p>
      <p>{w("cross", studies)}</p>
      <p>{w("less")}</p>
    </>
  );
}
