/**
 * The text below the play of the zip's page: `ZipperModel`, `ZipperComputed`, `ZipperTrick`.
 *
 * Apart from `zipper-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `zipper-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Setup } from "./simulate/zipper";
import { BendChart } from "./zipper-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.zipper.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.zipper.${key}`), symbol };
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

export function ZipperModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.teeth")}</p>
      <Equation
        tex={String.raw`s = P - 2t, \qquad s < 2h`}
        reads={p("model.locked")}
        symbols={[symbol("s", "s", "mm"), symbol("P", "P", "mm"), symbol("t", "t", "mm"), symbol("h", "h", "mm")]}
      />
      <p>{p("model.bend")}</p>
      <Equation
        tex={String.raw`\begin{aligned} g &= P\left(1 + \frac{w}{R}\right) - t \\ g &\ge t + h \end{aligned}`}
        reads={p("model.opening")}
        symbols={[symbol("g", "g", "mm"), symbol("w", "w", "mm"), symbol("R", "R", "mm")]}
      />
      <p>{p("model.missing")}</p>
      <p>{p("model.history")}</p>
    </>
  );
}

export function ZipperComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed_form")}</p>
      <Equation
        tex={String.raw`R \le \frac{P\,w}{h - s}, \qquad \theta = \frac{h - s}{w}`}
        reads={p("computed.widest")}
        symbols={[
          symbol("R", "R", "mm"),
          symbol("P", "P", "mm"),
          symbol("w", "w", "mm"),
          symbol("h", "h", "mm"),
          symbol("s", "s", "mm"),
          symbol(String.raw`\theta`, "theta", "rad"),
        ]}
      />
      <p>{p("computed.slider")}</p>
      <Equation
        tex={String.raw`\begin{aligned} F &= 2S\,\tan(\alpha + \varphi) \\ F' &= 2S\,\tan(\alpha - \varphi) \\ \tan\varphi &= \mu \end{aligned}`}
        reads={p("computed.wedge")}
        symbols={[
          symbol("F", "F", "N"),
          symbol("F'", "Fopen", "N"),
          symbol("S", "S", "N"),
          symbol(String.raw`\alpha`, "alpha", "°"),
          symbol(String.raw`\varphi`, "phi", "°"),
          symbol(String.raw`\mu`, "mu"),
        ]}
      />
      <Linked text={p("computed.link_wedge")} exhibit="wedge" />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ZipperTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-2">
          <BendChart setup={start} shown={figures(start)} />
          <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.forces")}</p>
      <Linked text={p("sweet.link_sewing")} exhibit="sewing" />
    </>
  );
}
