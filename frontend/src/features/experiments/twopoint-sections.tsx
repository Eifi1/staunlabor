/**
 * The text below the two points' play: `TwopointModel`, `TwopointComputed`, `TwopointTrick`.
 *
 * Apart from `twopoint-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `twopoint-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BodyView } from "./twopoint-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.twopoint.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.twopoint.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function TwopointModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`n = \frac{1}{s^2}`}
        reads={p("model.density")}
        symbols={[symbol("n", "n", "1/cm²"), symbol("s", "s", "cm")]}
      />
      <p>{p("model.rule")}</p>
      <Equation
        tex={String.raw`P = \min\!\left(1,\ \max\!\left(0,\ \frac{d}{s} - 1\right)\right)`}
        reads={p("model.chance")}
        symbols={[symbol("P", "P"), symbol("d", "d", "mm"), symbol("s", "s", "mm")]}
      />
      <Equation
        tex={String.raw`d_2 = 2\,s`}
        reads={p("model.sure")}
        symbols={[symbol("d_2", "d2", "mm"), symbol("s", "s", "mm")]}
      />
      <p>{p("model.compare")}</p>
      <p>{p("model.more")}</p>
    </>
  );
}

export function TwopointComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.grid")}</p>
      <Equation
        tex={String.raw`k_{\pm} = \left\lfloor \pm\frac{d}{2s} - u + \frac{1}{2} \right\rfloor`}
        reads={p("computed.nearest")}
        symbols={[symbol(String.raw`k_{\pm}`, "k"), symbol("d", "d", "mm"), symbol("s", "s", "mm"), symbol("u", "u")]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.disputed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function TwopointTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.body")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <BodyView />
        <figcaption className="text-center text-caption text-muted">{p("body.caption")}</figcaption>
      </figure>
      <p>{p("sweet.brain")}</p>
      <Linked text={p("sweet.weber")} exhibit="weber" />
      <Linked text={p("sweet.feel")} exhibit="feel" />
    </>
  );
}
