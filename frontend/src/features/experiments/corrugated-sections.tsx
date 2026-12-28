/**
 * The text below the folded sheet's play: `CorrugatedModel`, `CorrugatedComputed`, `CorrugatedTrick`.
 *
 * Apart from `corrugated-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `corrugated-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./corrugated-views";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/corrugated";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.corrugated.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.corrugated.${key}`),
    symbol,
    area: symbol("I", "I", "mm⁴"),
    wall: symbol("s", "s", "mm"),
    thick: symbol("t", "t", "mm"),
    height: symbol("h", "h", "mm"),
    gap: symbol("L", "L", "m"),
    load: symbol("F", "F", "N"),
    own: symbol("q", "q", "N/m"),
    stiff: symbol("E", "E", "GPa"),
    buckling: symbol(String.raw`\sigma_\text{b}`, "sigmab", "MPa"),
    strength: symbol(String.raw`\sigma_\text{d}`, "sigmad", "MPa"),
  };
}

export function CorrugatedModel() {
  const { p, symbol, area, wall, thick, height, gap, load, own, stiff, buckling } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} I = \frac{n\,s\,t}{12}\left(h^2 + t^2\cos^2\theta\right) \\ h = s\,\sin\theta \end{gathered}`}
        reads={p("model.area")}
        symbols={[area, symbol("n", "n"), wall, thick, height, symbol(String.raw`\theta`, "theta", "°")]}
      />
      <p>{p("model.area_numbers")}</p>
      <Equation
        tex={String.raw`w = \frac{5\,q\,L^4}{384\,E\,I} + \frac{F\,L^3}{48\,E\,I}`}
        reads={p("model.sag")}
        symbols={[symbol("w", "w", "mm"), own, gap, stiff, area, load]}
      />
      <p>{p("model.sag_numbers")}</p>
      <p>{p("model.buckling_intro")}</p>
      <Equation
        tex={String.raw`\sigma_\text{b} = \frac{23.9\,\pi^2\sqrt{E\,E_\text{q}}}{12\,(1-\nu^2)}\left(\frac{t}{s}\right)^2`}
        reads={p("model.buckling")}
        symbols={[
          buckling,
          stiff,
          symbol(String.raw`E_\text{q}`, "Eq", "GPa"),
          symbol(String.raw`\nu^2`, "nu"),
          thick,
          wall,
        ]}
      />
      <p>{p("model.buckling_numbers")}</p>
    </>
  );
}

export function CorrugatedComputed() {
  const { p, symbol, area, height, gap, load, own, buckling, strength } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{F\,L}{4} + \frac{q\,L^2}{8} = M \\ M = \min\left(\frac{\sigma_\text{d}\,I}{c},\ \frac{2\,\sigma_\text{b}\,I}{h}\right) \end{gathered}`}
        reads={p("computed.moment")}
        symbols={[load, gap, own, symbol("M", "M", "N·m"), strength, buckling, area, symbol("c", "c", "mm"), height]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.paper")}</p>
      <p>{p("computed.left_out")}</p>
      <p>{p("computed.real")}</p>
    </>
  );
}

export function CorrugatedTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "girder" | "buckling") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.limit")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.board")}</p>
      <p>
        {p("sweet.links")} {link("girder")}, {link("buckling")}
      </p>
    </>
  );
}
