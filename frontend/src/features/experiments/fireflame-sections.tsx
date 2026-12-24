/**
 * The text below the flame's play: `FireflameModel`, `FireflameComputed`, `FireflameTrick`.
 *
 * Apart from `fireflame-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `fireflame-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { HoleChart } from "./fireflame-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.fireflame.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.fireflame.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function FireflameModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`d = \frac{\mathit{Pe}\cdot\alpha}{S}`}
        reads={p("model.rule")}
        symbols={[
          symbol("d", "d", "mm"),
          symbol(String.raw`\mathit{Pe}`, "Pe"),
          symbol(String.raw`\alpha`, "alpha", "mm²/s"),
          symbol("S", "S", "mm/s"),
        ]}
      />
      <p>{p("model.rule_numbers")}</p>
      <Equation
        tex={String.raw`\varphi = \frac{x}{1 - x}\cdot\frac{2}{0.2095}`}
        reads={p("model.ratio")}
        symbols={[symbol(String.raw`\varphi`, "phi"), symbol("x", "x")]}
      />
      <p>{p("model.ratio_numbers")}</p>
      <p>{p("model.found")}</p>
      <p>{p("model.accidents")}</p>
    </>
  );
}

export function FireflameComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.speeds")}</p>
      <Equation
        tex={String.raw`w = \frac{l}{N} - b`}
        reads={p("computed.gauze")}
        symbols={[symbol("w", "w", "mm"), symbol("l", "l", "mm"), symbol("N", "N"), symbol("b", "b", "mm")]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function FireflameTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.mixture")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <HoleChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
      </figure>
      <p>{p("sweet.draught")}</p>
      <Linked text={p("sweet.candle")} exhibit="candle" />
    </>
  );
}
