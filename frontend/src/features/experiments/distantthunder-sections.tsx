/**
 * The text below far thunder's play: `DistantthunderModel`, `DistantthunderComputed`, `DistantthunderTrick`.
 *
 * Apart from `distantthunder-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `distantthunder-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ReachChart } from "./distantthunder-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Way } from "./simulate/distantthunder";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.distantthunder.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.distantthunder.${key}`), symbol };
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

export function DistantthunderModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`A = a\,d, \qquad \frac{p}{p_0} = 10^{-A/20}`}
        reads={p("model.law")}
        symbols={[
          symbol("A", "A", "dB"),
          symbol("a", "a", "dB/km"),
          symbol("d", "d", "km"),
          symbol("p", "p", "Pa"),
          symbol("p_0", "p0", "Pa"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`d_{10} = \frac{20\ \text{dB}}{a}`}
        reads={p("model.reach")}
        symbols={[symbol("d_{10}", "d10", "km"), symbol("a", "a", "dB/km")]}
      />
      <p>{p("model.why")}</p>
      <Equation
        tex={String.raw`A_\text{S} = 20\,\lg\frac{d}{d_0}`}
        reads={p("model.spread")}
        symbols={[symbol(String.raw`A_\text{S}`, "AS", "dB"), symbol("d", "d", "km"), symbol("d_0", "d0", "km")]}
      />
      <p>{p("model.source")}</p>
      <p>{p("model.left_out")}</p>
      <Linked text={p("model.rolls")} exhibit="thunder" />
    </>
  );
}

export function DistantthunderComputed() {
  const { p, symbol } = useWords();
  const kelvin = symbol("T", "T", "K");
  const ratio = symbol(String.raw`\vartheta`, "theta");
  const oxygen = symbol(String.raw`f_\text{O}`, "fO", "Hz");
  const nitrogen = symbol(String.raw`f_\text{N}`, "fN", "Hz");
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} a ={}& 8.686\,f^2\,\big(1.84\cdot10^{-11}\,\vartheta^{1/2} \\ &+ \vartheta^{-5/2}\,(z_\text{O} + z_\text{N})\big) \\[4pt] z_\text{O} ={}& \frac{0.01275\,e^{-2239.1/T}}{f_\text{O} + f^2/f_\text{O}} \\[4pt] z_\text{N} ={}& \frac{0.1068\,e^{-3352/T}}{f_\text{N} + f^2/f_\text{N}} \end{aligned}`}
        reads={p("computed.absorption")}
        symbols={[
          symbol("a", "a_m", "dB/m"),
          symbol("f", "f", "Hz"),
          kelvin,
          ratio,
          symbol(String.raw`z_\text{O},\ z_\text{N}`, "z", "s²/m"),
          oxygen,
          nitrogen,
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} f_\text{O} ={}& 24 + 40\,400\,h\,\frac{0.02 + h}{0.391 + h} \\[4pt] f_\text{N} ={}& \vartheta^{-1/2}\,\big(9 \\ &+ 280\,h\,e^{-4.17\,(\vartheta^{-1/3} - 1)}\big) \end{aligned}`}
        reads={p("computed.relaxation")}
        symbols={[oxygen, nitrogen, symbol("h", "h", "%"), ratio]}
      />
      <Equation
        tex={String.raw`\begin{aligned} h &= h_\text{r}\,10^{\,4.6151 - 6.8346\,u} \\ u &= (273.16\ \text{K}/T)^{1.261} \end{aligned}`}
        reads={p("computed.humidity")}
        symbols={[symbol("h", "h", "%"), symbol(String.raw`h_\text{r}`, "hr", "%"), symbol("u", "u"), kelvin]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.lesson")}</p>
    </>
  );
}

export function DistantthunderTrick({ way }: { way: Way | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {way && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ReachChart way={way} shown={figures(way)} />
          <figcaption className="text-center text-caption text-muted">{p("chart.reach_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.numbers")}</p>
      <p>{p("sweet.foghorn")}</p>
      <Linked text={p("sweet.elephants")} exhibit="elephantcall" />
    </>
  );
}
