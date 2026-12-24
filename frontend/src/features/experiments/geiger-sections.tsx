/**
 * The text below the Geiger counter's play: `GeigerModel`, `GeigerComputed`, `GeigerTrick`.
 *
 * Apart from `geiger-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `geiger-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { RutherfordChart } from "./geiger-views";
import { INTERVAL_S, RUTHERFORD, scatterRatio } from "./simulate/geiger";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.geiger.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string, o?: Record<string, string>) => t(`experiments.geiger.${key}`, o), symbol };
}

/** A sentence that leads to another exhibit. */
function Leads({ words, to }: { words: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {words} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

/** What chance makes of the gaps and of the numbers. */
function ChanceEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`S(t) = e^{-r\,t}`}
        reads={p("model.gaps")}
        symbols={[symbol("S", "S"), symbol("t", "t", "s"), symbol("r", "r", "1/s")]}
      />
      <p>{p("model.shares")}</p>
      <Equation
        tex={String.raw`P_n = \frac{x^n\,e^{-x}}{n!}`}
        reads={p("model.counts")}
        symbols={[symbol("P_n", "Pn"), symbol("n", "n"), symbol("x", "x"), symbol("n!", "factorial")]}
      />
    </>
  );
}

/** How exact a count is, and what the dead time takes from it. */
function CountEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\sigma = \sqrt{N}, \qquad \frac{\sigma}{N} = \frac{1}{\sqrt N}`}
        reads={p("model.scatter")}
        symbols={[symbol(String.raw`\sigma`, "sigma"), symbol("N", "N")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} m = \frac{r}{1 + r\,\tau} \\[8pt] r = \frac{m}{1 - m\,\tau} \end{gathered}`}
        reads={p("model.dead")}
        symbols={[symbol("m", "m", "1/s"), symbol("r", "r", "1/s"), symbol(String.raw`\tau`, "tau", "s")]}
      />
      <p>{p("model.tube")}</p>
    </>
  );
}

export function GeigerModel() {
  const { p } = useWords();
  return (
    <>
      <ChanceEquations />
      <CountEquations />
      <Leads words={p("model.decay")} to="decay" />
      <Leads words={p("model.shielding")} to="shielding" />
    </>
  );
}

export function GeigerComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`t = -\frac{\ln(1 - u)}{r}`}
        reads={p("computed.draw")}
        symbols={[symbol("t", "wait", "s"), symbol("u", "u"), symbol("r", "r", "1/s")]}
      />
      <p>{p("computed.minute")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function GeigerTrick() {
  const { p } = useWords();
  const locale = useLocale();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.worry", { seconds: formatNumber(INTERVAL_S, 1, locale) })}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <RutherfordChart />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.verdict", { ratio: formatNumber(scatterRatio(RUTHERFORD), 2, locale) })}</p>
      <Leads words={p("sweet.runs")} to="runs" />
    </>
  );
}
