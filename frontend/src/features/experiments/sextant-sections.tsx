/**
 * The text below the sextant's play: `SextantModel`, `SextantComputed`, `SextantTrick`.
 *
 * Apart from `sextant-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `sextant-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { EarthView } from "./sextant-views";
import { figures, type Sight } from "./simulate/sextant";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.sextant.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.sextant.${key}`), symbol };
}

export function SextantModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.mirrors_intro")}</p>
      <Equation
        tex={String.raw`h' = 2\,\alpha`}
        reads={p("model.mirrors")}
        symbols={[symbol("h'", "reading", "°"), symbol(String.raw`\alpha`, "alpha", "°")]}
      />
      <p>{p("model.steady")}</p>
      <p>{p("model.noon_intro")}</p>
      <Equation
        tex={String.raw`\varphi = \delta \pm (90^\circ - h)`}
        reads={p("model.noon")}
        symbols={[
          symbol(String.raw`\varphi`, "phi", "°"),
          symbol(String.raw`\delta`, "delta", "°"),
          symbol("h", "h", "°"),
        ]}
      />
      <p>{p("model.clock_intro")}</p>
      <Equation
        tex={String.raw`\lambda = 15^\circ/\text{h} \cdot (12\,\text{h} - t)`}
        reads={p("model.clock")}
        symbols={[symbol(String.raw`\lambda`, "lambda", "°"), symbol("t", "t", "h")]}
      />
      <p>{p("model.seconds")}</p>
    </>
  );
}

export function SextantComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`h = h' - k - R + 16'`}
        reads={p("computed.sum")}
        symbols={[symbol("h", "h", "°"), symbol("h'", "reading", "°"), symbol("k", "k", "′"), symbol("R", "R", "′")]}
      />
      <Equation
        tex={String.raw`k = 1.75'\,\sqrt{H}`}
        reads={p("computed.dip")}
        symbols={[symbol("k", "k", "′"), symbol("H", "H", "m")]}
      />
      <Equation
        tex={String.raw`R = \cot\!\left(h_\text{s} + \frac{7.31}{h_\text{s} + 4.4}\right)`}
        reads={p("computed.refraction")}
        symbols={[symbol("R", "R", "′"), symbol(String.raw`h_\text{s}`, "hs", "°")]}
      />
      <p>{p("computed.forgotten")}</p>
      <p>{p("computed.noon")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SextantTrick({ sight }: { sight: Sight | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.angle")}</p>
      {sight && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <EarthView sight={sight} shown={figures(sight)} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.mile")}</p>
      <p>{p("sweet.history")}</p>
      <p>{p("sweet.eyes")}</p>
      <ul className="list-disc space-y-1 pl-5">
        {(["startrails", "eratosthenes", "analemma", "gps"] as const).map((exhibit) => (
          <li key={exhibit}>
            {p(`links.${exhibit}`)}{" "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </li>
        ))}
      </ul>
    </>
  );
}
