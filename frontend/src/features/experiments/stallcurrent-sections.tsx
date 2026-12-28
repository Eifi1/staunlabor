/**
 * The text below the play of the blocked motor's page: `StallcurrentModel`, `StallcurrentComputed`, `StallcurrentTrick`.
 *
 * Apart from `stallcurrent-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `stallcurrent-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { WarmChart } from "./stallcurrent-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.stallcurrent.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.stallcurrent.${key}`), symbol };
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

export function StallcurrentModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`I = \frac{U - k\,\omega}{R}`}
        reads={p("model.current")}
        symbols={[
          symbol("I", "I", "A"),
          symbol("U", "U", "V"),
          symbol("k", "k", "V·s"),
          symbol(String.raw`\omega`, "omega", "1/s"),
          symbol("R", "R", "Ω"),
        ]}
      />
      <p>{p("model.held")}</p>
      <Equation
        tex={String.raw`P = I^2\,R`}
        reads={p("model.heat")}
        symbols={[symbol("P", "P", "W"), symbol("I", "I", "A"), symbol("R", "R", "Ω")]}
      />
      <p>{p("model.square")}</p>
      <p>{p("model.away")}</p>
      <p>{p("model.insulation")}</p>
      <Linked text={p("model.link_dynamo")} exhibit="bikedynamo" />
    </>
  );
}

export function StallcurrentComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.motor")}</p>
      <Equation
        tex={String.raw`I = \frac{M + M_f}{k}`}
        reads={p("computed.load")}
        symbols={[
          symbol("I", "I", "A"),
          symbol("M", "M", "N·m"),
          symbol("M_f", "Mf", "N·m"),
          symbol("k", "kt", "N·m/A"),
        ]}
      />
      <Equation
        tex={String.raw`R = R_{25}\,\bigl(1 + \alpha\,(T - 25)\bigr)`}
        reads={p("computed.copper")}
        symbols={[
          symbol("R", "R", "Ω"),
          symbol("R_{25}", "R25", "Ω"),
          symbol(String.raw`\alpha`, "alpha", "1/K"),
          symbol("T", "T", "°C"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} C\,\frac{dT}{dt} &= I^2 R - \frac{T - T_G}{r} \\[4pt] C_G\,\frac{dT_G}{dt} &= \frac{T - T_G}{r} - \frac{T_G - 25}{r_G} \end{aligned}`}
        reads={p("computed.warms")}
        symbols={[
          symbol("T", "T", "°C"),
          symbol("T_G", "TG", "°C"),
          symbol("t", "t", "s"),
          symbol("I", "I", "A"),
          symbol("R", "R", "Ω"),
          symbol("C", "C", "J/K"),
          symbol("C_G", "CG", "J/K"),
          symbol("r", "r", "K/W"),
          symbol("r_G", "rG", "K/W"),
        ]}
      />
      <p>{p("computed.sheet")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
      <p>{p("computed.mains")}</p>
      <Linked text={p("computed.link_homopolar")} exhibit="homopolar" />
    </>
  );
}

export function StallcurrentTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <WarmChart />
        <figcaption className="text-center text-caption text-muted">{p("warm.caption")}</figcaption>
      </figure>
      <p>{p("sweet.voltage")}</p>
      <p>{p("sweet.start")}</p>
      <p>{p("sweet.best")}</p>
      <Linked text={p("sweet.link_fuse")} exhibit="fuse" />
    </>
  );
}
