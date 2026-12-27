/**
 * The text below the thread's play: `DnathreadModel`, `DnathreadComputed`, `DnathreadTrick`.
 *
 * Apart from `dnathread-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `dnathread-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./dnathread-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Thread } from "./simulate/dnathread";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.dnathread.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.dnathread.${key}`), symbol };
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

export function DnathreadModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`L = N\,\frac{h}{z}`}
        reads={p("model.length")}
        symbols={[symbol("L", "L", "m"), symbol("N", "N"), symbol("h", "h", "m"), symbol("z", "z")]}
      />
      <p>{p("model.length_numbers")}</p>
      <Equation
        tex={String.raw`s = \frac{3\,d^2 L}{2\,D^3}`}
        reads={p("model.share")}
        symbols={[symbol("s", "s"), symbol("d", "d", "m"), symbol("L", "L", "m"), symbol("D", "D", "m")]}
      />
      <p>{p("model.share_numbers")}</p>
      <Equation
        tex={String.raw`c = \frac{2\,N}{8\,B}`}
        reads={p("model.discs")}
        symbols={[symbol("c", "c"), symbol("N", "N"), symbol("B", "B", "Byte")]}
      />
      <p>{p("model.discs_numbers")}</p>
      <p>{p("model.spools")}</p>
      <Linked text={p("model.link_codon")} exhibit="codon" />
      <Linked text={p("model.link_copies")} exhibit="copies" />
    </>
  );
}

export function DnathreadComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L_F &= L\,\frac{F}{D} \\[6pt] d_F &= d\,\frac{F}{D} \end{aligned}`}
        reads={p("computed.football")}
        symbols={[
          symbol("L_F", "LF", "m"),
          symbol("d_F", "dF", "m"),
          symbol("L", "L", "m"),
          symbol("d", "d", "m"),
          symbol("F", "F", "m"),
          symbol("D", "D", "m"),
        ]}
      />
      <Equation
        tex={String.raw`D_{\min} = \sqrt[3]{\frac{3\,d^2 L}{2\,q}}`}
        reads={p("computed.narrowest")}
        symbols={[
          symbol(String.raw`D_{\min}`, "Dmin", "m"),
          symbol("d", "d", "m"),
          symbol("L", "L", "m"),
          symbol("q", "q"),
        ]}
      />
      <Equation
        tex={String.raw`G = n_c\,L`}
        reads={p("computed.all")}
        symbols={[symbol("G", "G", "m"), symbol("n_c", "nc"), symbol("L", "L", "m")]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function DnathreadTrick({ thread }: { thread: Thread | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.football")}</p>
      {thread && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView thread={thread} f={figures(thread)} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.written")}</p>
      <p>{p("sweet.errors")}</p>
      <p>{p("sweet.fern")}</p>
      <p>{p("sweet.honest")}</p>
    </>
  );
}
