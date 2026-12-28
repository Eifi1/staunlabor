/**
 * The text below the play of the pins that are music: `MusicboxModel`, `MusicboxComputed`, `MusicboxTrick`.
 *
 * Apart from `musicbox-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `musicbox-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.musicbox.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.musicbox.${key}`), symbol };
}

export function MusicboxModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.when_intro")}</p>
      <Equation
        tex={String.raw`t = \frac{m}{16}\,T`}
        reads={p("model.when")}
        symbols={[symbol("t", "t", "s"), symbol("m", "m"), symbol("T", "T", "s")]}
      />
      <p>{p("model.which_intro")}</p>
      <Equation
        tex={String.raw`f = \frac{3.516}{2\pi}\,\frac{d}{L^2}\sqrt{\frac{E}{12\,\rho}}`}
        reads={p("model.which")}
        symbols={[
          symbol("f", "f", "Hz"),
          symbol("d", "d", "m"),
          symbol("L", "L", "m"),
          symbol("E", "E", "Pa"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
        ]}
      />
      <p>{p("model.which_numbers")}</p>
      <p>{p("model.weights")}</p>
      <p>{p("model.brake")}</p>
    </>
  );
}

export function MusicboxComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.pitch_intro")}</p>
      <Equation
        tex={String.raw`f = 440\,\mathrm{Hz}\cdot 2^{k/12}`}
        reads={p("computed.pitch")}
        symbols={[symbol("f", "f", "Hz"), symbol("k", "k")]}
      />
      <p>{p("computed.share_intro")}</p>
      <Equation
        tex={String.raw`\frac{a}{16}\,T \ge r`}
        reads={p("computed.share")}
        symbols={[symbol("a", "a"), symbol("T", "T", "s"), symbol("r", "r", "s")]}
      />
      <p>{p("computed.search")}</p>
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
      <p>{p("computed.sound")}</p>
    </>
  );
}

/** A sentence that leads to another exhibit. */
function Leads({ to, words }: { to: "vinyl" | "rulerbuzz" | "tuningfork"; words: string }) {
  const { t } = useTranslation();
  return (
    <p>
      {words} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function MusicboxTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.places")}</p>
      <p>{p("sweet.spare")}</p>
      <p>{p("sweet.speed")}</p>
      <p>{p("sweet.shift")}</p>
      <Leads to="vinyl" words={p("sweet.vinyl")} />
      <Leads to="rulerbuzz" words={p("sweet.ruler")} />
      <Leads to="tuningfork" words={p("sweet.fork")} />
    </>
  );
}
